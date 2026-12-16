package com.synergia.platform.workspace.service;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Component
public class WorkspaceEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(WorkspaceEventPublisher.class);

    private final SimpMessagingTemplate messagingTemplate;

    public WorkspaceEventPublisher(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void broadcast(UUID workspaceId, String type, Map<String, Object> data) {
        Runnable sendAction = () -> {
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
            } catch (Exception ex) {
                log.debug("Failed broadcasting workspace event {} for {}: {}", type, workspaceId, ex.getMessage());
            }
        };
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    sendAction.run();
                }
            });
        } else {
            sendAction.run();
        }
    }
}
