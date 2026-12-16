package com.synergia.platform.challenge.service;

import static com.synergia.platform.challenge.service.ChallengeValidator.generateUniqueSlug;
import static com.synergia.platform.challenge.service.ChallengeValidator.trimOrNull;
import static com.synergia.platform.challenge.service.ChallengeValidator.validateCriteriaWeights;
import static com.synergia.platform.challenge.service.ChallengeValidator.validateTimeline;

import com.synergia.platform.application.repository.ChallengeApplicationRepository;
import com.synergia.platform.challenge.api.ChallengeDtos.*;
import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.domain.ChallengeCategory;
import com.synergia.platform.challenge.domain.ChallengeRequiredSkill;
import com.synergia.platform.challenge.domain.ChallengeTag;
import com.synergia.platform.challenge.domain.EvaluationCriterion;
import com.synergia.platform.challenge.repository.ChallengeCategoryRepository;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.challenge.repository.ChallengeRequiredSkillRepository;
import com.synergia.platform.challenge.repository.ChallengeTagRepository;
import com.synergia.platform.challenge.repository.EvaluationCriterionRepository;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.InvalidStateTransitionException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.pagination.PageResponse;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.organization.repository.OrganizationMemberRepository;
import com.synergia.platform.organization.repository.OrganizationRepository;
import com.synergia.platform.organization.service.OrganizationService;
import com.synergia.platform.user.domain.Skill;
import com.synergia.platform.user.repository.SkillRepository;
import com.synergia.platform.user.repository.UserProfileRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ChallengeService {

    private final ChallengeRepository challengeRepository;
    private final ChallengeCategoryRepository categoryRepository;
    private final ChallengeTagRepository tagRepository;
    private final ChallengeRequiredSkillRepository requiredSkillRepository;
    private final EvaluationCriterionRepository criterionRepository;
    private final OrganizationService organizationService;
    private final SkillRepository skillRepository;
    private final AuditService auditService;
    private final ChallengeMapper challengeMapper;
    private final boolean requireApprovalOnPublish;

    public ChallengeService(
        ChallengeRepository challengeRepository,
        ChallengeCategoryRepository categoryRepository,
        ChallengeTagRepository tagRepository,
        ChallengeRequiredSkillRepository requiredSkillRepository,
        EvaluationCriterionRepository criterionRepository,
        OrganizationRepository organizationRepository,
        OrganizationMemberRepository organizationMemberRepository,
        OrganizationService organizationService,
        SkillRepository skillRepository,
        UserProfileRepository profileRepository,
        ChallengeApplicationRepository applicationRepository,
        AuditService auditService
    ) {
        this(
            challengeRepository, categoryRepository, tagRepository, requiredSkillRepository,
            criterionRepository, organizationRepository, organizationMemberRepository,
            organizationService, skillRepository, profileRepository, applicationRepository,
            auditService, false
        );
    }

    public ChallengeService(
        ChallengeRepository challengeRepository,
        ChallengeCategoryRepository categoryRepository,
        ChallengeTagRepository tagRepository,
        ChallengeRequiredSkillRepository requiredSkillRepository,
        EvaluationCriterionRepository criterionRepository,
        OrganizationRepository organizationRepository,
        OrganizationMemberRepository organizationMemberRepository,
        OrganizationService organizationService,
        SkillRepository skillRepository,
        UserProfileRepository profileRepository,
        ChallengeApplicationRepository applicationRepository,
        AuditService auditService,
        boolean requireApprovalOnPublish
    ) {
        this(
            challengeRepository,
            categoryRepository,
            tagRepository,
            requiredSkillRepository,
            criterionRepository,
            organizationService,
            skillRepository,
            auditService,
            new ChallengeMapper(
                categoryRepository,
                tagRepository,
                requiredSkillRepository,
                criterionRepository,
                organizationRepository,
                organizationMemberRepository,
                profileRepository,
                applicationRepository
            ),
            requireApprovalOnPublish
        );
    }

    @Autowired
    public ChallengeService(
        ChallengeRepository challengeRepository,
        ChallengeCategoryRepository categoryRepository,
        ChallengeTagRepository tagRepository,
        ChallengeRequiredSkillRepository requiredSkillRepository,
        EvaluationCriterionRepository criterionRepository,
        OrganizationService organizationService,
        SkillRepository skillRepository,
        AuditService auditService,
        ChallengeMapper challengeMapper,
        @Value("${synergia.moderation.require-challenge-approval:false}") boolean requireApprovalOnPublish
    ) {
        this.challengeRepository = challengeRepository;
        this.categoryRepository = categoryRepository;
        this.tagRepository = tagRepository;
        this.requiredSkillRepository = requiredSkillRepository;
        this.criterionRepository = criterionRepository;
        this.organizationService = organizationService;
        this.skillRepository = skillRepository;
        this.auditService = auditService;
        this.challengeMapper = challengeMapper;
        this.requireApprovalOnPublish = requireApprovalOnPublish;
    }

    @Transactional
    public ChallengeDetailResponse create(UUID actorId, CreateChallengeRequest req) {
        if (req.organizationId() != null) {
            organizationService.requireOrgRole(req.organizationId(), actorId, "OWNER", "ADMIN", "CHALLENGE_MANAGER");
        }
        ChallengeCategory category = categoryRepository.findBySlug(req.categorySlug())
            .orElseThrow(() -> new BadRequestException("UNKNOWN_CATEGORY", "Unknown category: " + req.categorySlug()));

        validateCriteriaWeights(req.evaluationCriteria());
        validateTimeline(req.applicationOpensAt(), req.applicationClosesAt(), req.startsAt(), req.dueAt());

        UUID challengeId = UUID.randomUUID();
        String slug = generateUniqueSlug(req.title(), challengeRepository);
        Challenge challenge = new Challenge(
            challengeId,
            slug,
            req.organizationId(),
            actorId,
            category,
            req.title().trim(),
            req.summary().trim(),
            req.problemStatement().trim(),
            req.desiredOutcome().trim(),
            req.expectedDeliverables().trim()
        );
        challenge.setBackgroundContext(trimOrNull(req.backgroundContext()));
        challenge.setConstraintsText(trimOrNull(req.constraintsText()));
        challenge.setEligibilityRequirements(trimOrNull(req.eligibilityRequirements()));
        challenge.setDifficulty(req.difficulty());
        challenge.setParticipationMode(req.participationMode());
        challenge.setVisibility(req.visibility() != null ? req.visibility() : "PUBLIC");
        challenge.setBlindEvaluation(req.blindEvaluation());
        challenge.setAllowResubmission(req.allowResubmission());
        challenge.setMaxParticipants(req.maxParticipants());
        challenge.setMaxTeamSize("SOLO".equals(req.participationMode()) ? 1 : req.maxTeamSize());
        challenge.setRewardDescription(trimOrNull(req.rewardDescription()));
        String currency = trimOrNull(req.rewardCurrency());
        challenge.setRewardCurrency(req.rewardAmountMinor() != null && currency == null ? "INR" : currency);
        challenge.setRewardAmountMinor(req.rewardAmountMinor());
        challenge.setRewardTerms(trimOrNull(req.rewardTerms()));
        challenge.setApplicationOpensAt(req.applicationOpensAt());
        challenge.setApplicationClosesAt(req.applicationClosesAt());
        challenge.setStartsAt(req.startsAt());
        challenge.setDueAt(req.dueAt());
        challenge.setStatus("DRAFT");
        challengeRepository.save(challenge);

        saveTags(challengeId, req.tags());
        saveRequiredSkills(challengeId, req.requiredSkills());
        saveCriteria(challengeId, req.evaluationCriteria());

        auditService.record("CHALLENGE_CREATED", "CHALLENGE", challengeId, Map.of("slug", slug));
        return getById(challengeId, Optional.of(new SynergiaUserPrincipal(actorId, null, "USER")));
    }

    @Transactional
    public ChallengeDetailResponse update(UUID challengeId, UUID actorId, UpdateChallengeRequest req) {
        Challenge challenge = challengeRepository.findWithCategoryById(challengeId)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        requireCanManage(challenge, actorId);

        if ("ARCHIVED".equals(challenge.getStatus()) || "CLOSED".equals(challenge.getStatus())) {
            throw new InvalidStateTransitionException("Closed or archived challenges cannot be edited.");
        }

        if (req.categorySlug() != null) {
            ChallengeCategory cat = categoryRepository.findBySlug(req.categorySlug())
                .orElseThrow(() -> new BadRequestException("UNKNOWN_CATEGORY", "Unknown category: " + req.categorySlug()));
            challenge.setCategory(cat);
        }
        if (req.title() != null) challenge.setTitle(req.title().trim());
        if (req.summary() != null) challenge.setSummary(req.summary().trim());
        if (req.problemStatement() != null) challenge.setProblemStatement(req.problemStatement().trim());
        if (req.backgroundContext() != null) challenge.setBackgroundContext(trimOrNull(req.backgroundContext()));
        if (req.desiredOutcome() != null) challenge.setDesiredOutcome(req.desiredOutcome().trim());
        if (req.constraintsText() != null) challenge.setConstraintsText(trimOrNull(req.constraintsText()));
        if (req.expectedDeliverables() != null) challenge.setExpectedDeliverables(req.expectedDeliverables().trim());
        if (req.eligibilityRequirements() != null) challenge.setEligibilityRequirements(trimOrNull(req.eligibilityRequirements()));
        if (req.difficulty() != null) challenge.setDifficulty(req.difficulty());
        if (req.participationMode() != null) challenge.setParticipationMode(req.participationMode());
        if (req.visibility() != null) challenge.setVisibility(req.visibility());
        if (req.blindEvaluation() != null) challenge.setBlindEvaluation(req.blindEvaluation());
        if (req.allowResubmission() != null) challenge.setAllowResubmission(req.allowResubmission());
        if (req.maxParticipants() != null) challenge.setMaxParticipants(req.maxParticipants());
        if (req.maxTeamSize() != null) challenge.setMaxTeamSize(req.maxTeamSize());
        if ("SOLO".equals(challenge.getParticipationMode())) {
            challenge.setMaxTeamSize(1);
        }
        if (req.rewardDescription() != null) challenge.setRewardDescription(trimOrNull(req.rewardDescription()));
        if (req.rewardCurrency() != null) {
            String currency = trimOrNull(req.rewardCurrency());
            challenge.setRewardCurrency(currency != null ? currency : "INR");
        } else if (req.rewardAmountMinor() != null && trimOrNull(challenge.getRewardCurrency()) == null) {
            challenge.setRewardCurrency("INR");
        }
        if (req.rewardAmountMinor() != null) challenge.setRewardAmountMinor(req.rewardAmountMinor());
        if (req.rewardTerms() != null) challenge.setRewardTerms(trimOrNull(req.rewardTerms()));

        Instant opens = req.applicationOpensAt() != null ? req.applicationOpensAt() : challenge.getApplicationOpensAt();
        Instant closes = req.applicationClosesAt() != null ? req.applicationClosesAt() : challenge.getApplicationClosesAt();
        Instant starts = req.startsAt() != null ? req.startsAt() : challenge.getStartsAt();
        Instant due = req.dueAt() != null ? req.dueAt() : challenge.getDueAt();
        validateTimeline(opens, closes, starts, due);
        challenge.setApplicationOpensAt(opens);
        challenge.setApplicationClosesAt(closes);
        challenge.setStartsAt(starts);
        challenge.setDueAt(due);

        challengeRepository.save(challenge);

        if (req.tags() != null) {
            tagRepository.deleteByChallengeId(challengeId);
            saveTags(challengeId, req.tags());
        }
        if (req.requiredSkills() != null) {
            requiredSkillRepository.deleteByChallengeId(challengeId);
            saveRequiredSkills(challengeId, req.requiredSkills());
        }
        if (req.evaluationCriteria() != null) {
            validateCriteriaWeights(req.evaluationCriteria());
            criterionRepository.deleteByChallengeId(challengeId);
            saveCriteria(challengeId, req.evaluationCriteria());
        }

        auditService.record("CHALLENGE_UPDATED", "CHALLENGE", challengeId, Map.of("status", challenge.getStatus()));
        return getById(challengeId, Optional.of(new SynergiaUserPrincipal(actorId, null, "USER")));
    }

    @Transactional
    public ChallengeDetailResponse publish(UUID challengeId, SynergiaUserPrincipal actor, ChallengeStatusActionRequest req) {
        Challenge challenge = challengeRepository.findWithCategoryById(challengeId)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        boolean isMod = actor.isModeratorOrAdmin();
        if (!isMod) {
            requireCanManage(challenge, actor.userId());
        }

        String current = challenge.getStatus();
        boolean submitOnly = req != null && Boolean.TRUE.equals(req.submitForReviewOnly());
        boolean requiresApproval = requireApprovalOnPublish && !isMod && "DRAFT".equals(current);

        if (!Set.of("DRAFT", "PENDING_REVIEW", "PAUSED").contains(current)) {
            throw new InvalidStateTransitionException("Cannot publish challenge from state " + current);
        }
        if ("PENDING_REVIEW".equals(current) && !isMod) {
            throw new ForbiddenActionException("This challenge is awaiting moderator review and cannot be self-published.");
        }

        List<EvaluationCriterion> criteria = criterionRepository.findByChallengeIdOrderBySortOrderAsc(challengeId);
        int weightSum = criteria.stream().mapToInt(cr -> cr.getWeightPercent()).sum();
        if (criteria.isEmpty() || weightSum != 100) {
            throw new BadRequestException("INVALID_RUBRIC", "Evaluation criteria weights must total 100% before publishing.");
        }

        if ((submitOnly || requiresApproval) && "DRAFT".equals(current)) {
            challenge.setStatus("PENDING_REVIEW");
            challengeRepository.save(challenge);
            auditService.record("CHALLENGE_SUBMITTED_FOR_REVIEW", "CHALLENGE", challengeId,
                Map.of("enforcedByPolicy", requiresApproval));
            return getById(challengeId, Optional.of(actor));
        }

        challenge.setStatus("PUBLISHED");
        if (challenge.getPublishedAt() == null) {
            challenge.setPublishedAt(Instant.now());
        }
        challenge.setModerationNote(req != null ? trimOrNull(req.reason()) : null);
        challengeRepository.save(challenge);
        auditService.record("CHALLENGE_PUBLISHED", "CHALLENGE", challengeId, Map.of("fromStatus", current));
        return getById(challengeId, Optional.of(actor));
    }

    @Transactional
    public ChallengeDetailResponse pause(UUID challengeId, SynergiaUserPrincipal actor, ChallengeStatusActionRequest req) {
        Challenge challenge = challengeRepository.findWithCategoryById(challengeId)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        if (!actor.isModeratorOrAdmin()) {
            requireCanManage(challenge, actor.userId());
        }
        if (!"PUBLISHED".equals(challenge.getStatus())) {
            throw new InvalidStateTransitionException("Only PUBLISHED challenges can be paused.");
        }
        challenge.setStatus("PAUSED");
        challengeRepository.save(challenge);
        auditService.record("CHALLENGE_PAUSED", "CHALLENGE", challengeId, Map.of("reason", req != null && req.reason() != null ? req.reason() : ""));
        return getById(challengeId, Optional.of(actor));
    }

    @Transactional
    public ChallengeDetailResponse close(UUID challengeId, SynergiaUserPrincipal actor, ChallengeStatusActionRequest req) {
        Challenge challenge = challengeRepository.findWithCategoryById(challengeId)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        if (!actor.isModeratorOrAdmin()) {
            requireCanManage(challenge, actor.userId());
        }
        if (!Set.of("PUBLISHED", "PAUSED").contains(challenge.getStatus())) {
            throw new InvalidStateTransitionException("Only PUBLISHED or PAUSED challenges can be closed.");
        }
        challenge.setStatus("CLOSED");
        challenge.setClosedAt(Instant.now());
        challengeRepository.save(challenge);
        auditService.record("CHALLENGE_CLOSED", "CHALLENGE", challengeId, Map.of("reason", req != null && req.reason() != null ? req.reason() : ""));
        return getById(challengeId, Optional.of(actor));
    }

    @Transactional
    public ChallengeDetailResponse archive(UUID challengeId, SynergiaUserPrincipal actor) {
        Challenge challenge = challengeRepository.findWithCategoryById(challengeId)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        if (!actor.isModeratorOrAdmin()) {
            requireCanManage(challenge, actor.userId());
        }
        if (!Set.of("DRAFT", "CLOSED", "REJECTED").contains(challenge.getStatus())) {
            throw new InvalidStateTransitionException("Challenge must be DRAFT, CLOSED, or REJECTED to archive.");
        }
        challenge.setStatus("ARCHIVED");
        challengeRepository.save(challenge);
        auditService.record("CHALLENGE_ARCHIVED", "CHALLENGE", challengeId, Map.of());
        return getById(challengeId, Optional.of(actor));
    }

    @Transactional
    public ChallengeDetailResponse reopenDraftFromRejected(UUID challengeId, SynergiaUserPrincipal actor) {
        Challenge challenge = challengeRepository.findWithCategoryById(challengeId)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        requireCanManage(challenge, actor.userId());
        if (!"REJECTED".equals(challenge.getStatus())) {
            throw new InvalidStateTransitionException("Only REJECTED challenges can return to DRAFT.");
        }
        challenge.setStatus("DRAFT");
        challengeRepository.save(challenge);
        auditService.record("CHALLENGE_RETURNED_TO_DRAFT", "CHALLENGE", challengeId, Map.of());
        return getById(challengeId, Optional.of(actor));
    }

    @Transactional(readOnly = true)
    public PageResponse<ChallengeCardResponse> searchPublic(
        String q,
        String categorySlug,
        String skillSlug,
        String difficulty,
        String participationMode,
        Boolean hasReward,
        String status,
        UUID orgId,
        String sortBy,
        int page,
        int size
    ) {
        String effectiveStatus = (status != null && Set.of("PUBLISHED", "CLOSED").contains(status))
            ? status
            : "PUBLISHED";
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 40);
        String qVal = trimOrNull(q) != null ? trimOrNull(q) : "";
        String catVal = trimOrNull(categorySlug) != null ? trimOrNull(categorySlug) : "";
        String skillVal = trimOrNull(skillSlug) != null ? trimOrNull(skillSlug) : "";
        String diffVal = trimOrNull(difficulty) != null ? trimOrNull(difficulty) : "";
        String modeVal = trimOrNull(participationMode) != null ? trimOrNull(participationMode) : "";
        String rewardMode = hasReward == null ? "ALL" : (Boolean.TRUE.equals(hasReward) ? "WITH_REWARD" : "NO_REWARD");
        String orgIdVal = orgId != null ? orgId.toString() : "";
        String normalizedSort = switch (sortBy != null ? sortBy : "newest") {
            case "deadline" -> "deadline";
            case "popularity", "popular" -> "popular";
            default -> "newest";
        };
        Page<Challenge> results = challengeRepository.searchPublic(
            effectiveStatus, qVal, catVal, skillVal, diffVal, modeVal, rewardMode, orgIdVal, normalizedSort,
            PageRequest.of(safePage, safeSize)
        );
        return PageResponse.from(mapChallengesToCards(results));
    }

    @Transactional(readOnly = true)
    public List<ChallengeCardResponse> listForOrganization(UUID orgId, Optional<SynergiaUserPrincipal> viewer) {
        boolean canManage = viewer.map(v -> v.isModeratorOrAdmin() || organizationService.isOrgChallengeManager(orgId, v.userId())).orElse(false);
        List<Challenge> list = challengeRepository.findByOrganizationIdOrderByCreatedAtDesc(orgId).stream()
            .filter(c -> canManage || ("PUBLISHED".equals(c.getStatus()) && "PUBLIC".equals(c.getVisibility())))
            .toList();
        return mapChallengeListToCards(list);
    }

    @Transactional(readOnly = true)
    public ChallengeDetailResponse getById(UUID challengeId, Optional<SynergiaUserPrincipal> viewer) {
        Challenge challenge = challengeRepository.findWithCategoryById(challengeId)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        boolean canManage = viewer.map(v -> canUserManage(challenge, v)).orElse(false);
        return challengeMapper.buildDetail(challenge, viewer, canManage);
    }

    @Transactional(readOnly = true)
    public ChallengeDetailResponse getBySlug(String slug, Optional<SynergiaUserPrincipal> viewer) {
        Challenge challenge = challengeRepository.findWithCategoryBySlug(slug)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        boolean canManage = viewer.map(v -> canUserManage(challenge, v)).orElse(false);
        return challengeMapper.buildDetail(challenge, viewer, canManage);
    }

    public Page<ChallengeCardResponse> mapChallengesToCards(Page<Challenge> page) {
        return challengeMapper.mapChallengesToCards(page);
    }

    public List<ChallengeCardResponse> mapChallengeListToCards(List<Challenge> challenges) {
        return challengeMapper.mapChallengeListToCards(challenges);
    }

    public boolean canUserManage(Challenge challenge, SynergiaUserPrincipal actor) {
        if (actor.isModeratorOrAdmin()) {
            return true;
        }
        if (challenge.getOrganizationId() != null) {
            return organizationService.isOrgChallengeManager(challenge.getOrganizationId(), actor.userId());
        }
        return challenge.getCreatedBy().equals(actor.userId());
    }

    public void requireCanManage(Challenge challenge, UUID actorId) {
        if (challenge.getOrganizationId() != null) {
            if (!organizationService.isOrgChallengeManager(challenge.getOrganizationId(), actorId)) {
                throw new ForbiddenActionException("You do not have permission to manage this organization challenge.");
            }
            return;
        }
        if (!challenge.getCreatedBy().equals(actorId)) {
            throw new ForbiddenActionException("You do not have permission to manage this challenge.");
        }
    }

    private void saveTags(UUID challengeId, List<String> tags) {
        if (tags == null || tags.isEmpty()) return;
        List<ChallengeTag> entities = tags.stream()
            .map(t -> t.trim().toLowerCase(Locale.ROOT))
            .filter(t -> !t.isBlank())
            .distinct()
            .map(t -> new ChallengeTag(challengeId, t))
            .toList();
        tagRepository.saveAll(entities);
    }

    private void saveRequiredSkills(UUID challengeId, List<RequiredSkillInput> skills) {
        if (skills == null || skills.isEmpty()) return;
        List<String> slugs = skills.stream().map(s -> s.skillSlug()).distinct().toList();
        Map<String, Skill> skillMap = new LinkedHashMap<>();
        skillRepository.findBySlugIn(slugs).forEach(s -> skillMap.put(s.getSlug(), s));

        List<ChallengeRequiredSkill> entities = new ArrayList<>();
        for (RequiredSkillInput input : skills) {
            Skill skill = skillMap.get(input.skillSlug());
            if (skill == null) {
                throw new BadRequestException("UNKNOWN_SKILL", "Unknown skill: " + input.skillSlug());
            }
            entities.add(new ChallengeRequiredSkill(UUID.randomUUID(), challengeId, skill, input.importance()));
        }
        requiredSkillRepository.saveAll(entities);
    }

    private void saveCriteria(UUID challengeId, List<EvaluationCriterionInput> criteria) {
        List<EvaluationCriterion> list = new ArrayList<>();
        for (int i = 0; i < criteria.size(); i++) {
            EvaluationCriterionInput c = criteria.get(i);
            list.add(new EvaluationCriterion(
                UUID.randomUUID(),
                challengeId,
                c.name().trim(),
                trimOrNull(c.description()),
                c.maxScore(),
                c.weightPercent(),
                i
            ));
        }
        criterionRepository.saveAll(list);
    }
}
