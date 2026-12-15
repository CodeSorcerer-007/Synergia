package com.synergia.platform.common.events;

import com.synergia.platform.common.email.EmailDeliveryService;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class OutboxProcessor {

    private static final Logger log = LoggerFactory.getLogger(OutboxProcessor.class);
    private final OutboxEventRepository outboxRepository;
    private final EmailDeliveryService emailDeliveryService;

    public OutboxProcessor(OutboxEventRepository outboxRepository, EmailDeliveryService emailDeliveryService) {
        this.outboxRepository = outboxRepository;
        this.emailDeliveryService = emailDeliveryService;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void processOnStartup() {
        processPending();
    }

    @Scheduled(fixedDelay = 30_000)
    @Transactional
    public void processScheduled() {
        processPending();
    }

    @Transactional
    public void processPending() {
        List<OutboxEvent> pending = outboxRepository.lockNextPendingBatch();
        for (OutboxEvent event : pending) {
            try {
                if ("SEND_EMAIL".equals(event.getEventType())) {
                    String to = String.valueOf(event.getPayload().getOrDefault("to", ""));
                    String subject = String.valueOf(event.getPayload().getOrDefault("subject", ""));
                    String body = String.valueOf(event.getPayload().getOrDefault("body", ""));
                    if (!to.isBlank()) {
                        var result = emailDeliveryService.sendTransactionalEmail(to, subject, body);
                        if (result != null && !result.delivered() && !"SKIPPED_UNCONFIGURED".equals(result.status())) {
                            String reason = "Transactional email delivery returned status " + result.status();
                            log.warn("Outbox event {} retry scheduled: {}", event.getId(), reason);
                            event.markRetry(reason);
                            outboxRepository.save(event);
                            continue;
                        }
                    }
                }
                event.markProcessed();
            } catch (Exception ex) {
                log.warn("Outbox event {} retry scheduled: {}", event.getId(), ex.getMessage());
                event.markRetry(ex.getMessage());
            }
            outboxRepository.save(event);
        }
    }
}
