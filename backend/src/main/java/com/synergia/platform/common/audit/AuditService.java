package com.synergia.platform.common.audit;

import com.synergia.platform.common.config.CorrelationIdFilter;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.slf4j.MDC;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public void record(String action, String resourceType, UUID resourceId, Map<String, Object> metadata) {
        var current = SynergiaUserPrincipal.currentOptional();
        UUID actorId = current.map(SynergiaUserPrincipal::userId).orElse(null);
        String actorEmail = current.map(SynergiaUserPrincipal::email).orElse(null);
        recordWithActor(actorId, actorEmail, action, resourceType, resourceId, metadata);
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public void recordWithActor(
        UUID actorId,
        String actorEmail,
        String action,
        String resourceType,
        UUID resourceId,
        Map<String, Object> metadata
    ) {
        String traceId = MDC.get(CorrelationIdFilter.TRACE_ID_KEY);
        AuditLog entry = new AuditLog(
            UUID.randomUUID(),
            actorId,
            actorEmail,
            action,
            resourceType,
            resourceId,
            metadata != null ? metadata : Map.of(),
            traceId,
            Instant.now()
        );
        auditLogRepository.save(entry);
    }
}
