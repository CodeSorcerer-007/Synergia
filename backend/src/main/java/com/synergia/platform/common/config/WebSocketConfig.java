package com.synergia.platform.common.config;

import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.UnauthorizedException;
import com.synergia.platform.common.security.JwtService;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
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
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final AppProperties properties;
    private final JwtService jwtService;
    private final WsTicketService wsTicketService;
    private final WorkspaceAccessGuard workspaceAccessGuard;

    public WebSocketConfig(
        AppProperties properties,
        JwtService jwtService,
        WsTicketService wsTicketService,
        @Lazy WorkspaceAccessGuard workspaceAccessGuard
    ) {
        this.properties = properties;
        this.jwtService = jwtService;
        this.wsTicketService = wsTicketService;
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
    public void configureClientInboundChannel(@NonNull ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override
            public @Nullable Message<?> preSend(@NonNull Message<?> message, @NonNull MessageChannel channel) {
                StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (accessor == null) {
                    return message;
                }
                if (StompCommand.CONNECT.equals(accessor.getCommand())) {
                    SynergiaUserPrincipal principal = authenticateConnect(accessor);
                    accessor.setUser(new UsernamePasswordAuthenticationToken(
                        principal, null, principal.authorities()
                    ));
                } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
                    if (!(accessor.getUser() instanceof UsernamePasswordAuthenticationToken auth)
                        || !(auth.getPrincipal() instanceof SynergiaUserPrincipal principal)) {
                        throw new UnauthorizedException("WebSocket authentication required.");
                    }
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
                    } else {
                        throw new ForbiddenActionException("Subscription to this destination is not permitted.");
                    }
                }
                return message;
            }
        });
    }

    private SynergiaUserPrincipal authenticateConnect(StompHeaderAccessor accessor) {
        String ticket = accessor.getFirstNativeHeader("X-WS-Ticket");
        if (ticket != null && !ticket.isBlank()) {
            var payload = wsTicketService.consumeTicket(ticket)
                .orElseThrow(() -> new UnauthorizedException("Invalid or expired WebSocket ticket."));
            return new SynergiaUserPrincipal(payload.userId(), payload.email(), payload.platformRole());
        }
        String authHeader = accessor.getFirstNativeHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            Jwt jwt = jwtService.decodeAndValidate(authHeader.substring(7));
            UUID userId = UUID.fromString(jwt.getSubject());
            String email = jwt.getClaimAsString("email");
            String role = jwt.getClaimAsString("platformRole");
            return new SynergiaUserPrincipal(userId, email, role != null ? role : "USER");
        }
        throw new UnauthorizedException("WebSocket CONNECT requires Authorization or X-WS-Ticket header.");
    }
}
