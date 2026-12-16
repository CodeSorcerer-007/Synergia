package com.synergia.platform.workspace.service;

import com.synergia.platform.attachment.repository.AttachmentRepository;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.validation.UrlValidator;
import com.synergia.platform.decision.domain.DecisionRecord;
import com.synergia.platform.decision.repository.DecisionRecordRepository;
import com.synergia.platform.research.domain.ResearchItem;
import com.synergia.platform.research.repository.ResearchItemRepository;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.workspace.api.WorkspaceDtos.*;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkspaceKnowledgeService {

    private final WorkspaceAccessGuard accessGuard;
    private final ResearchItemRepository researchRepository;
    private final DecisionRecordRepository decisionRepository;
    private final AttachmentRepository attachmentRepository;
    private final UserProfileRepository profileRepository;
    private final AuditService auditService;
    private final WorkspaceEventPublisher eventPublisher;

    public WorkspaceKnowledgeService(
        WorkspaceAccessGuard accessGuard,
        ResearchItemRepository researchRepository,
        DecisionRecordRepository decisionRepository,
        AttachmentRepository attachmentRepository,
        UserProfileRepository profileRepository,
        AuditService auditService,
        WorkspaceEventPublisher eventPublisher
    ) {
        this.accessGuard = accessGuard;
        this.researchRepository = researchRepository;
        this.decisionRepository = decisionRepository;
        this.attachmentRepository = attachmentRepository;
        this.profileRepository = profileRepository;
        this.auditService = auditService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public List<ResearchItemResponse> listResearch(UUID workspaceId, SynergiaUserPrincipal actor) {
        var ctx = accessGuard.requireReadAccess(workspaceId, actor);
        boolean maskBlind = ctx.challenge().isBlindEvaluation() && ctx.isEvaluator();
        List<ResearchItem> items = researchRepository.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);
        Map<UUID, UserProfile> profiles = (items.isEmpty() || maskBlind) ? Map.of() :
            profileRepository.findByUserIdIn(items.stream().map(r -> r.getAddedBy()).distinct().toList())
                .stream().collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));
        return items.stream().map(r -> new ResearchItemResponse(
            r.getId(),
            r.getWorkspaceId(),
            r.getTitle(),
            r.getUrl(),
            r.getAttachmentId(),
            r.getSummary(),
            r.getSourceType(),
            r.getTags(),
            r.getNotes(),
            maskBlind ? null : r.getAddedBy(),
            maskBlind ? "Team Participant" : (profiles.containsKey(r.getAddedBy()) ? profiles.get(r.getAddedBy()).getDisplayName() : "Member"),
            r.getCreatedAt()
        )).toList();
    }

    @Transactional
    public ResearchItemResponse addResearchItem(UUID workspaceId, SynergiaUserPrincipal actor, CreateResearchItemRequest req) {
        accessGuard.requireCollaborationWrite(workspaceId, actor);
        String validatedUrl = UrlValidator.requireSafeHttpUrl(req.url(), "Research URL");
        String summaryText = trimOrNull(req.summary());
        String notesText = trimOrNull(req.notes());
        if (validatedUrl == null && req.attachmentId() == null && summaryText == null && notesText == null) {
            throw new BadRequestException(
                "MISSING_SOURCE",
                "Provide a reference URL, an uploaded workspace attachment, or research notes."
            );
        }
        if (req.attachmentId() != null) {
            var att = attachmentRepository.findById(req.attachmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Attachment not found."));
            if (!"WORKSPACE".equals(att.getResourceType()) || !att.getResourceId().equals(workspaceId)) {
                throw new BadRequestException("Attachment does not belong to this workspace.");
            }
        }

        ResearchItem item = new ResearchItem(
            UUID.randomUUID(),
            workspaceId,
            req.title().trim(),
            validatedUrl,
            req.attachmentId(),
            summaryText,
            req.sourceType(),
            req.tags() != null ? req.tags().stream().map(t -> t.trim()).distinct().toList() : List.of(),
            notesText,
            actor.userId()
        );
        researchRepository.save(item);
        eventPublisher.broadcast(workspaceId, "RESEARCH_ADDED", Map.of("researchItemId", item.getId()));
        UserProfile p = profileRepository.findById(actor.userId()).orElse(null);
        return new ResearchItemResponse(
            item.getId(), workspaceId, item.getTitle(), item.getUrl(), item.getAttachmentId(),
            item.getSummary(), item.getSourceType(), item.getTags(), item.getNotes(),
            actor.userId(), p != null ? p.getDisplayName() : "Member", item.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<DecisionRecordResponse> listDecisions(UUID workspaceId, SynergiaUserPrincipal actor) {
        var ctx = accessGuard.requireReadAccess(workspaceId, actor);
        boolean maskBlind = ctx.challenge().isBlindEvaluation() && ctx.isEvaluator();
        List<DecisionRecord> list = decisionRepository.findByWorkspaceIdOrderByDecidedAtDesc(workspaceId);
        Map<UUID, UserProfile> profiles = (list.isEmpty() || maskBlind) ? Map.of() :
            profileRepository.findByUserIdIn(list.stream().map(d -> d.getOwnerId()).distinct().toList())
                .stream().collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));
        return list.stream().map(d -> new DecisionRecordResponse(
            d.getId(),
            d.getWorkspaceId(),
            d.getTitle(),
            d.getContext(),
            d.getDecisionText(),
            d.getAlternativesConsidered(),
            d.getConsequences(),
            d.getStatus(),
            maskBlind ? null : d.getOwnerId(),
            maskBlind ? "Team Participant" : (profiles.containsKey(d.getOwnerId()) ? profiles.get(d.getOwnerId()).getDisplayName() : "Member"),
            d.getSupersededById(),
            d.getDecidedAt(),
            d.getCreatedAt()
        )).toList();
    }

    @Transactional
    public DecisionRecordResponse addDecision(UUID workspaceId, SynergiaUserPrincipal actor, CreateDecisionRequest req) {
        accessGuard.requireCollaborationWrite(workspaceId, actor);
        UUID newId = UUID.randomUUID();

        DecisionRecord oldToSupersede = null;
        if (req.supersedesDecisionId() != null) {
            oldToSupersede = decisionRepository.findById(req.supersedesDecisionId())
                .orElseThrow(() -> new ResourceNotFoundException("Superseded decision record not found."));
            if (!oldToSupersede.getWorkspaceId().equals(workspaceId)) {
                throw new BadRequestException("Decision belongs to a different workspace.");
            }
        }

        DecisionRecord record = new DecisionRecord(
            newId,
            workspaceId,
            req.title().trim(),
            req.context().trim(),
            req.decisionText().trim(),
            trimOrNull(req.alternativesConsidered()),
            trimOrNull(req.consequences()),
            req.status(),
            actor.userId()
        );
        // Persist and flush new record BEFORE updating old.superseded_by_id so the self-referential FK never fails
        decisionRepository.saveAndFlush(record);
        if (oldToSupersede != null) {
            oldToSupersede.markSupersededBy(newId);
            decisionRepository.save(oldToSupersede);
        }
        auditService.record("DECISION_RECORDED", "WORKSPACE", workspaceId, Map.of("decisionId", newId.toString()));
        eventPublisher.broadcast(workspaceId, "DECISION_RECORDED", Map.of("decisionId", newId));
        UserProfile p = profileRepository.findById(actor.userId()).orElse(null);
        return new DecisionRecordResponse(
            record.getId(), workspaceId, record.getTitle(), record.getContext(), record.getDecisionText(),
            record.getAlternativesConsidered(), record.getConsequences(), record.getStatus(),
            actor.userId(), p != null ? p.getDisplayName() : "Member", null, record.getDecidedAt(), record.getCreatedAt()
        );
    }

    private String trimOrNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
