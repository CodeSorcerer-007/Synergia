package com.synergia.platform.common.config;

import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.UnauthorizedException;
import com.synergia.platform.common.security.JwtService;
import com.synergia.platform.common.security.RealtimeSessionRegistry;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.security.UserAuthStateService;
import com.synergia.platform.common.security.WsTicketService;
import com.synergia.platform.workspace.service.WorkspaceAccessGuard;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Lazy;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketTransportRegistration;
import org.springframework.web.socket.handler.WebSocketHandlerDecorator;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final AppProperties properties;
    private final JwtService jwtService;
    private final WsTicketService wsTicketService;
    private final UserAuthStateService userAuthStateService;
    private final RealtimeSessionRegistry sessionRegistry;
    private final WorkspaceAccessGuard workspaceAccessGuard;

    public WebSocketConfig(
        AppProperties properties,
        JwtService jwtService,
        WsTicketService wsTicketService,
        UserAuthStateService userAuthStateService,
        RealtimeSessionRegistry sessionRegistry,
        @Lazy WorkspaceAccessGuard workspaceAccessGuard
    ) {
        this.properties = properties;
        this.jwtService = jwtService;
        this.wsTicketService = wsTicketService;
        this.userAuthStateService = userAuthStateService;
        this.sessionRegistry = sessionRegistry;
        this.workspaceAccessGuard = workspaceAccessGuard;
    }

    @Override
    public void configureMessageBroker(@NonNull MessageBrokerRegistry config) {
        config.enableSimpleBroker("/topic", "/queue");
        config.setApplicationDestinationPrefixes("/app");
        config.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(@NonNull StompEndpointRegistry registry) {
        List<String> rawOrigins = (properties.ws() != null && properties.ws().allowedOrigins() != null)
            ? properties.ws().allowedOrigins()
            : List.of("http://localhost:5173");
        List<String> origins = rawOrigins.stream().map(s -> s.trim()).filter(s -> !s.isBlank()).toList();
        List<String> resolved = origins.isEmpty() ? List.of("http://localhost:5173") : origins;
        registry.addEndpoint("/ws")
            .setAllowedOriginPatterns(resolved.toArray(String[]::new));
    }

    @Override
    public void configureWebSocketTransport(@NonNull WebSocketTransportRegistration registration) {
        registration.addDecoratorFactory(handler -> new WebSocketHandlerDecorator(handler) {
            @Override
            public void afterConnectionEstablished(@NonNull WebSocketSession session) throws Exception {
                sessionRegistry.registerTransportSession(session);
                super.afterConnectionEstablished(session);
            }

            @Override
            public void afterConnectionClosed(@NonNull WebSocketSession session, @NonNull CloseStatus closeStatus)
                throws Exception {
                sessionRegistry.unregisterTransportSession(session.getId());
                super.afterConnectionClosed(session, closeStatus);
            }
        });
    }

    @Override
    public void configureClientInboundChannel(@NonNull ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override
            public @Nullable Message<?> preSend(@NonNull Message<?> message, @NonNull MessageChannel channel) {
                StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (accessor == null || accessor.getCommand() == null) {
                    return message;
                }
                String sessionId = accessor.getSessionId();
                StompCommand command = accessor.getCommand();
                if (StompCommand.CONNECT.equals(command)) {
                    SynergiaUserPrincipal principal = authenticateConnect(accessor);
                    accessor.setUser(new UsernamePasswordAuthenticationToken(
                        principal, null, principal.authorities()
                    ));
                    sessionRegistry.bindUser(sessionId, principal.userId());
                } else if (StompCommand.SUBSCRIBE.equals(command)) {
                    SynergiaUserPrincipal principal = requireActiveSessionPrincipal(accessor);
                    String destination = accessor.getDestination();
                    if (destination == null) {
                        throw new ForbiddenActionException("Invalid subscription destination.");
                    }
                    if (destination.startsWith("/topic/workspaces/")) {
                        String rawId = destination.substring("/topic/workspaces/".length()).split("/")[0];
                        UUID workspaceId;
                        try {
                            workspaceId = UUID.fromString(rawId);
                        } catch (IllegalArgumentException ex) {
                            throw new ForbiddenActionException("Invalid workspace subscription destination.");
                        }
                        if (!workspaceAccessGuard.hasReadAccess(workspaceId, principal)) {
                            throw new ForbiddenActionException("Cannot subscribe to private workspace events.");
                        }
                        sessionRegistry.recordWorkspaceSubscription(sessionId, accessor.getSubscriptionId(), workspaceId);
                    } else {
                        throw new ForbiddenActionException("Subscription to this destination is not permitted.");
                    }
                } else if (StompCommand.UNSUBSCRIBE.equals(command)) {
                    sessionRegistry.removeSubscription(sessionId, accessor.getSubscriptionId());
                } else if (StompCommand.SEND.equals(command)) {
                    requireActiveSessionPrincipal(accessor);
                    throw new ForbiddenActionException("Direct client publishing to STOMP destinations is not permitted.");
                } else if (StompCommand.DISCONNECT.equals(command)) {
                    sessionRegistry.unregisterTransportSession(sessionId);
                }
                return message;
            }
        });
    }

    private SynergiaUserPrincipal requireActiveSessionPrincipal(StompHeaderAccessor accessor) {
        if (!(accessor.getUser() instanceof UsernamePasswordAuthenticationToken auth)
            || !(auth.getPrincipal() instanceof SynergiaUserPrincipal principal)) {
            throw new UnauthorizedException("WebSocket authentication required.");
        }
        var state = userAuthStateService.findCurrentState(principal.userId())
            .filter(s -> s.isActive())
            .orElseThrow(() -> new UnauthorizedException("Account is no longer active."));
        return new SynergiaUserPrincipal(state.userId(), state.email(), state.platformRole());
    }

    private SynergiaUserPrincipal authenticateConnect(StompHeaderAccessor accessor) {
        String ticket = accessor.getFirstNativeHeader("X-WS-Ticket");
        if (ticket != null && !ticket.isBlank()) {
            var payload = wsTicketService.consumeTicket(ticket)
                .orElseThrow(() -> new UnauthorizedException("Invalid or expired WebSocket ticket."));
            var state = userAuthStateService.findCurrentState(payload.userId())
                .filter(s -> s.isActive())
                .orElseThrow(() -> new UnauthorizedException("Account is not active."));
            return new SynergiaUserPrincipal(state.userId(), state.email(), state.platformRole());
        }
        String authHeader = accessor.getFirstNativeHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            Jwt jwt = jwtService.decodeAndValidate(authHeader.substring(7));
            UUID userId = UUID.fromString(jwt.getSubject());
            Object rawTv = jwt.getClaim("tv");
            Long tv = rawTv instanceof Number n ? n.longValue() : 0L;
            if (!userAuthStateService.isTokenVersionValid(userId, tv)) {
                throw new UnauthorizedException("Session has been revoked.");
            }
            var state = userAuthStateService.findCurrentState(userId)
                .filter(s -> s.isActive())
                .orElseThrow(() -> new UnauthorizedException("Account is not active."));
            return new SynergiaUserPrincipal(state.userId(), state.email(), state.platformRole());
        }
        throw new UnauthorizedException("WebSocket CONNECT requires Authorization or X-WS-Ticket header.");
    }
}
