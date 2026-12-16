package com.synergia.platform.common.security;

import com.synergia.platform.notification.service.NotificationService;
import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Predicate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;

/**
 * Tracks live STOMP WebSocket sessions and workspace subscriptions per user so removing a user
 * from a team/organization or deactivating their account immediately terminates active streams.
 */
@Service
public class RealtimeSessionRegistry {

    private static final Logger log = LoggerFactory.getLogger(RealtimeSessionRegistry.class);

    private final NotificationService notificationService;

    private final Map<String, WebSocketSession> sessionsById = new ConcurrentHashMap<>();
    private final Map<String, UUID> userBySessionId = new ConcurrentHashMap<>();
    private final Map<UUID, Set<String>> sessionIdsByUser = new ConcurrentHashMap<>();
    private final Map<String, Map<String, UUID>> workspaceBySubIdPerSession = new ConcurrentHashMap<>();

    public RealtimeSessionRegistry(@Lazy NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    public void registerTransportSession(WebSocketSession session) {
        if (session != null) {
            String sessionId = session.getId();
            if (!sessionId.isBlank()) {
                sessionsById.put(sessionId, session);
            }
        }
    }

    public void bindUser(String sessionId, UUID userId) {
        if (sessionId == null || userId == null) {
            return;
        }
        userBySessionId.put(sessionId, userId);
        sessionIdsByUser.computeIfAbsent(userId, _ -> ConcurrentHashMap.newKeySet()).add(sessionId);
    }

    public void recordWorkspaceSubscription(String sessionId, String subscriptionId, UUID workspaceId) {
        if (sessionId == null || workspaceId == null) {
            return;
        }
        String effectiveSubId = (subscriptionId != null && !subscriptionId.isBlank())
            ? subscriptionId
            : workspaceId.toString();
        workspaceBySubIdPerSession
            .computeIfAbsent(sessionId, _ -> new ConcurrentHashMap<>())
            .put(effectiveSubId, workspaceId);
    }

    public void removeSubscription(String sessionId, String subscriptionId) {
        if (sessionId == null || subscriptionId == null) {
            return;
        }
        Map<String, UUID> subs = workspaceBySubIdPerSession.get(sessionId);
        if (subs != null) {
            subs.remove(subscriptionId);
        }
    }

    public void unregisterTransportSession(String sessionId) {
        if (sessionId == null) {
            return;
        }
        sessionsById.remove(sessionId);
        workspaceBySubIdPerSession.remove(sessionId);
        UUID userId = userBySessionId.remove(sessionId);
        if (userId != null) {
            Set<String> userSessions = sessionIdsByUser.get(userId);
            if (userSessions != null) {
                userSessions.remove(sessionId);
                if (userSessions.isEmpty()) {
                    sessionIdsByUser.remove(userId, userSessions);
                }
            }
        }
    }

    /**
     * Immediately closes every active WebSocket session and SSE notification stream for a user.
     */
    public int disconnectUser(UUID userId, String reason) {
        if (userId == null) {
            return 0;
        }
        if (notificationService != null) {
            notificationService.closeEmittersForUser(userId);
        }
        Set<String> sessionIds = sessionIdsByUser.get(userId);
        if (sessionIds == null || sessionIds.isEmpty()) {
            return 0;
        }
        int closed = 0;
        for (String sessionId : Set.copyOf(sessionIds)) {
            if (closeSession(sessionId, reason)) {
                closed++;
            }
        }
        return closed;
    }

    /**
     * Immediately closes any WebSocket session of {@code userId} currently subscribed to {@code workspaceId}.
     */
    public int disconnectUserFromWorkspace(UUID userId, UUID workspaceId, String reason) {
        if (userId == null || workspaceId == null) {
            return 0;
        }
        return revalidateUserWorkspaces(userId, wsId -> !workspaceId.equals(wsId), reason);
    }

    /**
     * Re-evaluates all workspace subscriptions held by {@code userId} and closes any session
     * subscribed to a workspace for which {@code stillHasAccess} returns {@code false}.
     */
    public int revalidateUserWorkspaces(UUID userId, Predicate<UUID> stillHasAccess, String reason) {
        if (userId == null) {
            return 0;
        }
        Set<String> sessionIds = sessionIdsByUser.get(userId);
        if (sessionIds == null || sessionIds.isEmpty()) {
            return 0;
        }
        int closed = 0;
        for (String sessionId : Set.copyOf(sessionIds)) {
            Map<String, UUID> subs = workspaceBySubIdPerSession.get(sessionId);
            if (subs == null || subs.isEmpty()) {
                continue;
            }
            boolean lostAnyAccess = subs.values().stream().anyMatch(wsId -> !stillHasAccess.test(wsId));
            if (lostAnyAccess && closeSession(sessionId, reason)) {
                closed++;
            }
        }
        return closed;
    }

    public int activeSessionCount(UUID userId) {
        Set<String> sessionIds = sessionIdsByUser.get(userId);
        return sessionIds == null ? 0 : sessionIds.size();
    }

    private boolean closeSession(String sessionId, String reason) {
        WebSocketSession session = sessionsById.get(sessionId);
        unregisterTransportSession(sessionId);
        if (session == null || !session.isOpen()) {
            return false;
        }
        try {
            session.close(new CloseStatus(CloseStatus.POLICY_VIOLATION.getCode(), reason));
            return true;
        } catch (IOException ex) {
            log.debug("Failed closing revoked WebSocket session {}: {}", sessionId, ex.getMessage());
            return false;
        }
    }
}
