package com.synergia.platform.workspace.service;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

@Component
public class WorkspaceEventPublisher {

    private final SimpMessagingTemplate messagingTemplate;

    public WorkspaceEventPublisher(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void broadcast(UUID workspaceId, String type, Map<String, Object> data) {
        try {
            messagingTemplate.convertAndSend(
                "/topic/workspaces/" + workspaceId,
                (Object) Map.of(
                    "type", type,
                    "workspaceId", workspaceId.toString(),
                    "data", data,
                    "timestamp", Instant.now().toString()
                )
            );
        } catch (Exception ignored) {
            // Live WebSocket broadcast must never break transactional persistence
        }
    }
}
