package com.synergia.platform.submission.service;

import com.synergia.platform.attachment.repository.AttachmentRepository;
import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.domain.EvaluationCriterion;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.challenge.repository.EvaluationCriterionRepository;
import com.synergia.platform.challenge.service.ChallengeService;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ConflictException;
import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.InvalidStateTransitionException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.validation.UrlValidator;
import com.synergia.platform.contribution.domain.ContributionRecord;
import com.synergia.platform.contribution.repository.ContributionRecordRepository;
import com.synergia.platform.evaluation.domain.Evaluation;
import com.synergia.platform.evaluation.domain.EvaluationScore;
import com.synergia.platform.evaluation.domain.EvaluatorAssignment;
import com.synergia.platform.evaluation.repository.EvaluationRepository;
import com.synergia.platform.evaluation.repository.EvaluationScoreRepository;
import com.synergia.platform.evaluation.repository.EvaluatorAssignmentRepository;
import com.synergia.platform.notification.service.NotificationService;
import com.synergia.platform.submission.api.DeliveryDtos.*;
import com.synergia.platform.submission.domain.Submission;
import com.synergia.platform.submission.domain.SubmissionItem;
import com.synergia.platform.submission.repository.SubmissionItemRepository;
import com.synergia.platform.submission.repository.SubmissionRepository;
import com.synergia.platform.team.domain.TeamMember;
import com.synergia.platform.team.repository.TeamMemberRepository;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
import com.synergia.platform.workspace.domain.Workspace;
import com.synergia.platform.workspace.repository.WorkspaceRepository;
import com.synergia.platform.workspace.service.WorkspaceAccessGuard;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SubmissionAndEvaluationService {

    private final SubmissionRepository submissionRepository;
    private final SubmissionItemRepository itemRepository;
    private final EvaluatorAssignmentRepository assignmentRepository;
    private final EvaluationRepository evaluationRepository;
    private final EvaluationScoreRepository scoreRepository;
    private final EvaluationCriterionRepository criterionRepository;
    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceAccessGuard accessGuard;
    private final ChallengeRepository challengeRepository;
    private final ChallengeService challengeService;
    private final TeamMemberRepository teamMemberRepository;
    private final AttachmentRepository attachmentRepository;
    private final ContributionRecordRepository contributionRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public SubmissionAndEvaluationService(
        SubmissionRepository submissionRepository,
        SubmissionItemRepository itemRepository,
        EvaluatorAssignmentRepository assignmentRepository,
        EvaluationRepository evaluationRepository,
        EvaluationScoreRepository scoreRepository,
        EvaluationCriterionRepository criterionRepository,
        WorkspaceRepository workspaceRepository,
        WorkspaceAccessGuard accessGuard,
        ChallengeRepository challengeRepository,
        ChallengeService challengeService,
        TeamMemberRepository teamMemberRepository,
        AttachmentRepository attachmentRepository,
        ContributionRecordRepository contributionRepository,
        UserRepository userRepository,
        UserProfileRepository profileRepository,
        NotificationService notificationService,
        AuditService auditService
    ) {
        this.submissionRepository = submissionRepository;
        this.itemRepository = itemRepository;
        this.assignmentRepository = assignmentRepository;
        this.evaluationRepository = evaluationRepository;
        this.scoreRepository = scoreRepository;
        this.criterionRepository = criterionRepository;
        this.workspaceRepository = workspaceRepository;
        this.accessGuard = accessGuard;
        this.challengeRepository = challengeRepository;
        this.challengeService = challengeService;
        this.teamMemberRepository = teamMemberRepository;
        this.attachmentRepository = attachmentRepository;
        this.contributionRepository = contributionRepository;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    @Transactional
    public SubmissionResponse createSubmission(UUID workspaceId, SynergiaUserPrincipal actor, CreateSubmissionRequest req) {
        var ctx = accessGuard.requireDeliverableAuthor(workspaceId, actor);
        Workspace ws = ctx.workspace();
        Challenge ch = ctx.challenge();

        Optional<Submission> latestOpt = submissionRepository.findTopByWorkspaceIdOrderByVersionNumberDesc(workspaceId);
        int nextVersion = 1;
        String targetStatus = "SUBMITTED";
        if (latestOpt.isPresent()) {
            Submission latest = latestOpt.get();
            if ("FINALIZED".equals(latest.getStatus()) || "ACCEPTED".equals(latest.getStatus())) {
                throw new InvalidStateTransitionException("Submission has already been accepted and finalized.");
            }
            if (!"REVISION_REQUESTED".equals(latest.getStatus()) && !ch.isAllowResubmission()) {
                throw new InvalidStateTransitionException("Resubmission is not permitted unless revisions are requested.");
            }
            nextVersion = latest.getVersionNumber() + 1;
            targetStatus = "REVISION_REQUESTED".equals(latest.getStatus()) ? "RESUBMITTED" : "SUBMITTED";
        }

        if (ch.getDueAt() != null && Instant.now().isAfter(ch.getDueAt())) {
            if (!req.extensionRequested()) {
                throw new BadRequestException("PAST_DEADLINE", "Challenge deadline has passed. Request an extension if allowed.");
            }
            if (req.extensionReason() == null || req.extensionReason().isBlank()) {
                throw new BadRequestException("EXTENSION_REASON_REQUIRED", "A written justification is required when requesting a post-deadline extension.");
            }
        }

        UUID subId = UUID.randomUUID();
        Submission submission = new Submission(
            subId,
            workspaceId,
            ch.getId(),
            nextVersion,
            actor.userId(),
            req.title().trim(),
            req.summary().trim(),
            UrlValidator.requireSafeHttpUrl(req.demoUrl(), "Demo URL"),
            UrlValidator.requireSafeHttpUrl(req.repoUrl(), "Repository URL"),
            targetStatus,
            req.extensionRequested(),
            req.extensionReason() != null ? req.extensionReason().trim() : null
        );
        submissionRepository.save(submission);

        List<UUID> itemAttachmentIds = req.items().stream()
            .map(i -> i.attachmentId())
            .filter(id -> id != null)
            .distinct()
            .toList();
        Map<UUID, com.synergia.platform.attachment.domain.Attachment> attachmentsById = itemAttachmentIds.isEmpty()
            ? Map.of()
            : attachmentRepository.findAllById(itemAttachmentIds).stream()
                .collect(Collectors.toMap(a -> a.getId(), Function.identity()));

        List<SubmissionItem> items = new ArrayList<>();
        for (SubmissionItemInput input : req.items()) {
            String extUrl = UrlValidator.requireSafeHttpUrl(input.externalUrl(), "Deliverable URL");
            if (input.attachmentId() != null) {
                var att = attachmentsById.get(input.attachmentId());
                if (att == null) {
                    throw new ResourceNotFoundException("Deliverable attachment not found.");
                }
                if (!"WORKSPACE".equals(att.getResourceType()) || !att.getResourceId().equals(workspaceId)) {
                    throw new BadRequestException("Attachment does not belong to this workspace.");
                }
            }
            items.add(new SubmissionItem(
                UUID.randomUUID(),
                subId,
                input.itemType(),
                input.title().trim(),
                input.description() != null ? input.description().trim() : null,
                extUrl,
                input.attachmentId()
            ));
        }
        itemRepository.saveAll(items);

        ws.setStatus("SUBMITTED");
        workspaceRepository.save(ws);

        // Notify publisher and assigned evaluators
        notificationService.notifyUser(
            ch.getCreatedBy(),
            "EVALUATIONS",
            "Deliverable v" + nextVersion + " submitted: " + ch.getTitle(),
            ws.getTitle() + " submitted version " + nextVersion + " (" + submission.getTitle() + ").",
            "/workspaces/" + workspaceId + "?tab=deliverables",
            Map.of("submissionId", subId.toString(), "version", nextVersion)
        );
        for (EvaluatorAssignment ea : assignmentRepository.findByChallengeId(ch.getId())) {
            if (ea.getWorkspaceId() == null || ea.getWorkspaceId().equals(workspaceId)) {
                notificationService.notifyUser(
                    ea.getEvaluatorId(),
                    "EVALUATIONS",
                    "Submission ready for evaluation: " + ch.getTitle(),
                    ws.getTitle() + " submitted deliverable v" + nextVersion + ".",
                    "/workspaces/" + workspaceId + "?tab=evaluation",
                    Map.of("submissionId", subId.toString())
                );
            }
        }

        auditService.record("SUBMISSION_CREATED", "SUBMISSION", subId,
            Map.of("workspaceId", workspaceId.toString(), "version", nextVersion, "status", targetStatus));
        return getSubmission(subId, actor);
    }

    @Transactional(readOnly = true)
    public List<SubmissionResponse> listForWorkspace(UUID workspaceId, SynergiaUserPrincipal actor) {
        var ctx = accessGuard.requireReadAccess(workspaceId, actor);
        List<Submission> list = submissionRepository.findByWorkspaceIdOrderByVersionNumberDesc(workspaceId);
        return buildSubmissionResponses(list, ctx.workspace(), ctx.challenge(), actor, ctx.isOrgManager());
    }

    @Transactional(readOnly = true)
    public SubmissionResponse getSubmission(UUID submissionId, SynergiaUserPrincipal actor) {
        Submission s = submissionRepository.findById(submissionId)
            .orElseThrow(() -> new ResourceNotFoundException("Submission not found."));
        var ctx = accessGuard.requireReadAccess(s.getWorkspaceId(), actor);
        return buildSubmissionResponses(List.of(s), ctx.workspace(), ctx.challenge(), actor, ctx.isOrgManager()).getFirst();
    }

    @Transactional
    public EvaluatorAssignmentResponse assignEvaluator(UUID challengeId, SynergiaUserPrincipal actor, AssignEvaluatorRequest req) {
        Challenge ch = challengeRepository.findById(challengeId)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        if (!actor.isModeratorOrAdmin()) {
            challengeService.requireCanManage(ch, actor.userId());
        }
        if (req.workspaceId() != null) {
            Workspace ws = workspaceRepository.findById(req.workspaceId())
                .orElseThrow(() -> new ResourceNotFoundException("Workspace not found."));
            if (!ws.getChallengeId().equals(challengeId)) {
                throw new BadRequestException("Workspace does not belong to this challenge.");
            }
        }

        String idStr = req.identifier().trim();
        Optional<User> target = idStr.contains("@")
            ? userRepository.findByNormalizedEmail(idStr.toLowerCase(Locale.ROOT))
            : profileRepository.findByUsername(idStr.toLowerCase(Locale.ROOT)).flatMap(p -> userRepository.findById(p.getUserId()));

        User evaluator = target.orElseThrow(() -> new ResourceNotFoundException("No registered user found for '" + idStr + "'."));

        if (assignmentRepository.findByChallengeIdAndWorkspaceIdAndEvaluatorId(challengeId, req.workspaceId(), evaluator.getId()).isPresent()) {
            throw new ConflictException("ALREADY_ASSIGNED", "Evaluator is already assigned.");
        }

        EvaluatorAssignment assignment = new EvaluatorAssignment(
            UUID.randomUUID(), challengeId, req.workspaceId(), evaluator.getId(), actor.userId()
        );
        assignmentRepository.save(assignment);

        notificationService.notifyUser(
            evaluator.getId(),
            "EVALUATIONS",
            "Assigned as evaluator: " + ch.getTitle(),
            "You were assigned to evaluate deliverables for '" + ch.getTitle() + "'.",
            req.workspaceId() != null ? "/workspaces/" + req.workspaceId() + "?tab=evaluation" : "/challenges/" + ch.getSlug(),
            Map.of("challengeId", challengeId.toString())
        );
        auditService.record("EVALUATOR_ASSIGNED", "CHALLENGE", challengeId,
            Map.of("evaluatorId", evaluator.getId().toString()));

        UserProfile p = profileRepository.findById(evaluator.getId()).orElse(null);
        return new EvaluatorAssignmentResponse(
            assignment.getId(),
            challengeId,
            req.workspaceId(),
            evaluator.getId(),
            p != null ? p.getUsername() : "evaluator",
            p != null ? p.getDisplayName() : "Evaluator",
            assignment.getStatus(),
            assignment.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<EvaluatorAssignmentResponse> listEvaluators(UUID challengeId, SynergiaUserPrincipal actor) {
        Challenge ch = challengeRepository.findById(challengeId)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        if (!actor.isModeratorOrAdmin()) {
            challengeService.requireCanManage(ch, actor.userId());
        }
        List<EvaluatorAssignment> list = assignmentRepository.findByChallengeId(challengeId);
        Map<UUID, UserProfile> profiles = list.isEmpty() ? Map.of() :
            profileRepository.findByUserIdIn(list.stream().map(ea -> ea.getEvaluatorId()).distinct().toList())
                .stream().collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));
        return list.stream().map(ea -> {
            UserProfile p = profiles.get(ea.getEvaluatorId());
            return new EvaluatorAssignmentResponse(
                ea.getId(), ea.getChallengeId(), ea.getWorkspaceId(), ea.getEvaluatorId(),
                p != null ? p.getUsername() : "evaluator",
                p != null ? p.getDisplayName() : "Evaluator",
                ea.getStatus(), ea.getCreatedAt()
            );
        }).toList();
    }

    @Transactional
    public EvaluationDto evaluateSubmission(UUID submissionId, SynergiaUserPrincipal actor, SubmitEvaluationRequest req) {
        Submission sub = submissionRepository.findById(submissionId)
            .orElseThrow(() -> new ResourceNotFoundException("Submission not found."));
        var ctx = accessGuard.requireReadAccess(sub.getWorkspaceId(), actor);
        Challenge ch = ctx.challenge();

        boolean isTeamParticipant = teamMemberRepository
            .findByTeamIdAndUserIdAndStatus(ctx.workspace().getTeamId(), actor.userId(), "ACTIVE")
            .map(m -> Set.of("TEAM_LEAD", "CONTRIBUTOR").contains(m.getRole()))
            .orElse(false);
        if (isTeamParticipant && !ctx.isOrgManager() && !actor.isAdmin()) {
            throw new ForbiddenActionException("Team members cannot evaluate their own team's submission.");
        }

        boolean isAssignedEvaluator = assignmentRepository.findByChallengeIdAndWorkspaceIdAndEvaluatorId(
            ch.getId(), sub.getWorkspaceId(), actor.userId()).isPresent()
            || assignmentRepository.findByChallengeIdAndWorkspaceIdAndEvaluatorId(ch.getId(), null, actor.userId()).isPresent()
            || ctx.isOrgManager();

        if (!isAssignedEvaluator) {
            throw new ForbiddenActionException("You are not authorized to evaluate this submission.");
        }
        if ("FINALIZED".equals(sub.getStatus())) {
            throw new InvalidStateTransitionException("Cannot evaluate a finalized submission.");
        }
        if (evaluationRepository.findBySubmissionIdAndEvaluatorId(submissionId, actor.userId()).isPresent()) {
            throw new ConflictException("ALREADY_EVALUATED", "You have already evaluated submission version " + sub.getVersionNumber() + ".");
        }

        List<EvaluationCriterion> criteria = criterionRepository.findByChallengeIdOrderBySortOrderAsc(ch.getId());
        Map<UUID, EvaluationCriterion> criterionMap = criteria.stream()
            .collect(Collectors.toMap(cr -> cr.getId(), Function.identity()));

        if (req.scores().size() != criteria.size()) {
            throw new BadRequestException("INCOMPLETE_SCORES", "Please score all " + criteria.size() + " evaluation criteria.");
        }

        BigDecimal weightedTotal = BigDecimal.ZERO;
        Map<UUID, CriterionScoreInput> byCriterion = new LinkedHashMap<>();
        for (CriterionScoreInput sInput : req.scores()) {
            EvaluationCriterion c = criterionMap.get(sInput.criterionId());
            if (c == null) {
                throw new BadRequestException("UNKNOWN_CRITERION", "Criterion does not belong to this challenge.");
            }
            if (sInput.score() < 0 || sInput.score() > c.getMaxScore()) {
                throw new BadRequestException(
                    "SCORE_OUT_OF_RANGE",
                    "Score for '" + c.getName() + "' must be between 0 and " + c.getMaxScore() + "."
                );
            }
            if (byCriterion.put(c.getId(), sInput) != null) {
                throw new BadRequestException("DUPLICATE_CRITERION", "Duplicate score for criterion " + c.getName());
            }
            BigDecimal ratio = BigDecimal.valueOf(sInput.score())
                .divide(BigDecimal.valueOf(c.getMaxScore()), 6, RoundingMode.HALF_UP);
            weightedTotal = weightedTotal.add(ratio.multiply(BigDecimal.valueOf(c.getWeightPercent())));
        }
        weightedTotal = weightedTotal.setScale(2, RoundingMode.HALF_UP);

        UUID evalId = UUID.randomUUID();
        boolean releaseImmediately = req.releaseFeedbackToTeam() && !ch.isBlindEvaluation();
        Evaluation evaluation = new Evaluation(
            evalId,
            submissionId,
            actor.userId(),
            weightedTotal,
            req.feedback().trim(),
            releaseImmediately,
            req.recommendation()
        );
        evaluationRepository.save(evaluation);

        List<EvaluationScore> scoreEntities = req.scores().stream()
            .map(s -> new EvaluationScore(UUID.randomUUID(), evalId, s.criterionId(), s.score(),
                s.comment() != null ? s.comment().trim() : null))
            .toList();
        scoreRepository.saveAll(scoreEntities);

        if (Set.of("SUBMITTED", "RESUBMITTED").contains(sub.getStatus())) {
            sub.setStatus("UNDER_EVALUATION");
            submissionRepository.save(sub);
        }

        auditService.record("SUBMISSION_EVALUATED", "SUBMISSION", submissionId,
            Map.of("evaluationId", evalId.toString(), "weightedScore", weightedTotal.toString()));

        return mapEvaluation(evaluation, criterionMap, scoreEntities,
            Map.of(actor.userId(), profileRepository.findById(actor.userId()).orElse(null)), false, 1);
    }

    @Transactional
    public SubmissionResponse requestRevision(UUID submissionId, SynergiaUserPrincipal actor, RequestRevisionRequest req) {
        Submission sub = submissionRepository.findById(submissionId)
            .orElseThrow(() -> new ResourceNotFoundException("Submission not found."));
        Challenge ch = challengeRepository.findById(sub.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));

        if (!actor.isModeratorOrAdmin()) {
            challengeService.requireCanManage(ch, actor.userId());
        }
        if ("FINALIZED".equals(sub.getStatus())) {
            throw new InvalidStateTransitionException("Finalized submissions cannot be sent back for revision.");
        }

        sub.setStatus("REVISION_REQUESTED");
        sub.setFinalOutcome("NEEDS_REVISION");
        sub.setFinalDecisionNote(req.reason().trim());
        submissionRepository.save(sub);

        notifyTeamMembers(sub.getWorkspaceId(), "EVALUATIONS",
            "Revision requested for v" + sub.getVersionNumber() + ": " + ch.getTitle(),
            "Publisher requested revisions: " + req.reason().trim(),
            "/workspaces/" + sub.getWorkspaceId() + "?tab=deliverables");

        auditService.record("SUBMISSION_REVISION_REQUESTED", "SUBMISSION", submissionId, Map.of());
        return getSubmission(submissionId, actor);
    }

    @Transactional
    public SubmissionResponse finalizeSubmission(UUID submissionId, SynergiaUserPrincipal actor, FinalizeSubmissionRequest req) {
        Submission sub = submissionRepository.findById(submissionId)
            .orElseThrow(() -> new ResourceNotFoundException("Submission not found."));
        Challenge ch = challengeRepository.findById(sub.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));

        if (!actor.isModeratorOrAdmin()) {
            challengeService.requireCanManage(ch, actor.userId());
        }
        if ("FINALIZED".equals(sub.getStatus())) {
            throw new InvalidStateTransitionException("Submission is already finalized.");
        }

        if (req.releaseAllFeedback()) {
            List<Evaluation> evals = evaluationRepository.findBySubmissionIdOrderByCreatedAtDesc(submissionId);
            evals.forEach(e -> e.setFeedbackReleased(true));
            evaluationRepository.saveAll(evals);
        }

        sub.setFinalOutcome(req.outcome());
        sub.setFinalDecisionNote(req.decisionNote() != null ? req.decisionNote().trim() : null);
        sub.setFinalizedBy(actor.userId());
        sub.setFinalizedAt(Instant.now());

        if ("NEEDS_REVISION".equals(req.outcome())) {
            sub.setStatus("REVISION_REQUESTED");
        } else if ("NOT_ACCEPTED".equals(req.outcome())) {
            sub.setStatus("NOT_ACCEPTED");
        } else {
            sub.setStatus("FINALIZED");
            Workspace ws = workspaceRepository.findById(sub.getWorkspaceId()).orElse(null);
            if (ws != null) {
                ws.setStatus("COMPLETED");
                workspaceRepository.save(ws);
                List<TeamMember> members = teamMemberRepository.findByTeamIdAndStatusOrderByJoinedAtAsc(ws.getTeamId(), "ACTIVE");
                for (TeamMember tm : members) {
                    if (Set.of("TEAM_LEAD", "CONTRIBUTOR").contains(tm.getRole())) {
                        ContributionRecord cr = new ContributionRecord(
                            UUID.randomUUID(),
                            tm.getUserId(),
                            ws.getId(),
                            ch.getId(),
                            "ACCEPTED_DELIVERABLE",
                            "Accepted Deliverable v" + sub.getVersionNumber() + ": " + sub.getTitle(),
                            tm.getResponsibilities(),
                            sub.getDemoUrl() != null ? sub.getDemoUrl() : sub.getRepoUrl(),
                            "PUBLISHER_CONFIRMED"
                        );
                        cr.verify("PUBLISHER_CONFIRMED", actor.userId());
                        contributionRepository.save(cr);
                    }
                }
            }
        }
        submissionRepository.save(sub);

        notifyTeamMembers(sub.getWorkspaceId(), "EVALUATIONS",
            "Submission outcome: " + req.outcome(),
            "Deliverable v" + sub.getVersionNumber() + " for '" + ch.getTitle() + "' was marked " + req.outcome() + ".",
            "/workspaces/" + sub.getWorkspaceId() + "?tab=evaluation");

        auditService.record("SUBMISSION_FINALIZED", "SUBMISSION", submissionId,
            Map.of("outcome", req.outcome(), "status", sub.getStatus()));
        return getSubmission(submissionId, actor);
    }

    private void notifyTeamMembers(UUID workspaceId, String category, String title, String body, String url) {
        workspaceRepository.findById(workspaceId).ifPresent(ws -> {
            for (TeamMember tm : teamMemberRepository.findByTeamIdAndStatusOrderByJoinedAtAsc(ws.getTeamId(), "ACTIVE")) {
                notificationService.notifyUser(tm.getUserId(), category, title, body, url,
                    Map.of("workspaceId", workspaceId.toString()));
            }
        });
    }

    private List<SubmissionResponse> buildSubmissionResponses(
        List<Submission> submissions,
        Workspace workspace,
        Challenge ch,
        SynergiaUserPrincipal viewer,
        boolean isOrgManager
    ) {
        if (submissions.isEmpty()) {
            return List.of();
        }
        List<UUID> subIds = submissions.stream().map(s -> s.getId()).toList();
        Map<UUID, List<SubmissionItem>> itemsBySub = itemRepository.findBySubmissionIdIn(subIds).stream()
            .collect(Collectors.groupingBy(i -> i.getSubmissionId()));

        List<Evaluation> allEvals = evaluationRepository.findBySubmissionIdIn(subIds);
        boolean isTeamNonEvaluator = ch.isBlindEvaluation() && workspace != null
            && teamMemberRepository.findByTeamIdAndUserIdAndStatus(workspace.getTeamId(), viewer.userId(), "ACTIVE")
                .map(tm -> !"EVALUATOR".equals(tm.getRole()))
                .orElse(false);

        Map<UUID, Submission> subById = submissions.stream()
            .collect(Collectors.toMap(s -> s.getId(), Function.identity()));

        List<Evaluation> allVisibleEvals = allEvals.stream()
            .filter(e -> {
                Submission s = subById.get(e.getSubmissionId());
                if (isOrgManager || viewer.isAdmin() || e.getEvaluatorId().equals(viewer.userId())) {
                    return true;
                }
                if (ch.isBlindEvaluation()) {
                    return isTeamNonEvaluator && e.isFeedbackReleased();
                }
                return e.isFeedbackReleased() || (s != null && "FINALIZED".equals(s.getStatus()));
            })
            .sorted(Comparator.comparing((Evaluation ev) -> ev.getCreatedAt()).reversed())
            .toList();

        Map<UUID, List<Evaluation>> evalsBySub = allVisibleEvals.stream()
            .collect(Collectors.groupingBy(e -> e.getSubmissionId()));

        Map<UUID, EvaluationCriterion> criterionMap = criterionRepository.findByChallengeIdOrderBySortOrderAsc(ch.getId())
            .stream().collect(Collectors.toMap(cr -> cr.getId(), Function.identity()));

        Map<UUID, List<EvaluationScore>> scoresByEval = allVisibleEvals.isEmpty() ? Map.of() :
            scoreRepository.findByEvaluationIdIn(allVisibleEvals.stream().map(ev -> ev.getId()).toList())
                .stream().collect(Collectors.groupingBy(sc -> sc.getEvaluationId()));

        Set<UUID> profileIds = new HashSet<>();
        submissions.forEach(s -> profileIds.add(s.getSubmittedBy()));
        allVisibleEvals.forEach(ev -> profileIds.add(ev.getEvaluatorId()));
        Map<UUID, UserProfile> profilesById = profileIds.isEmpty() ? Map.of() :
            profileRepository.findByUserIdIn(profileIds).stream()
                .collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));

        boolean maskSubmitterForBlindEvaluator = ch.isBlindEvaluation()
            && !isOrgManager && !viewer.isAdmin() && !isTeamNonEvaluator;
        boolean maskEvaluatorForBlindTeam = ch.isBlindEvaluation()
            && isTeamNonEvaluator && !isOrgManager && !viewer.isAdmin();

        List<SubmissionResponse> out = new ArrayList<>(submissions.size());
        for (Submission s : submissions) {
            UserProfile submitter = maskSubmitterForBlindEvaluator ? null : profilesById.get(s.getSubmittedBy());
            List<SubmissionItemDto> items = itemsBySub.getOrDefault(s.getId(), List.of()).stream()
                .map(i -> new SubmissionItemDto(i.getId(), i.getItemType(), i.getTitle(), i.getDescription(), i.getExternalUrl(), i.getAttachmentId()))
                .toList();
            List<Evaluation> visibleEvals = evalsBySub.getOrDefault(s.getId(), List.of());
            List<EvaluationDto> evalDtos = new ArrayList<>(visibleEvals.size());
            int evalIdx = 1;
            for (Evaluation e : visibleEvals) {
                evalDtos.add(mapEvaluation(
                    e, criterionMap, scoresByEval.getOrDefault(e.getId(), List.of()), profilesById,
                    maskEvaluatorForBlindTeam, evalIdx++
                ));
            }

            BigDecimal avgScore = null;
            if (!evalDtos.isEmpty()) {
                BigDecimal sum = evalDtos.stream().map(dto -> dto.weightedScore()).reduce(BigDecimal.ZERO, (a, b) -> a.add(b));
                avgScore = sum.divide(BigDecimal.valueOf(evalDtos.size()), 2, RoundingMode.HALF_UP);
            }

            out.add(new SubmissionResponse(
                s.getId(),
                s.getWorkspaceId(),
                s.getChallengeId(),
                s.getVersionNumber(),
                maskSubmitterForBlindEvaluator ? null : s.getSubmittedBy(),
                maskSubmitterForBlindEvaluator ? "Team Participant" : (submitter != null ? submitter.getDisplayName() : "Team Lead"),
                s.getTitle(),
                s.getSummary(),
                s.getDemoUrl(),
                s.getRepoUrl(),
                s.getStatus(),
                s.getFinalOutcome(),
                s.getFinalDecisionNote(),
                s.isExtensionRequested(),
                s.getExtensionReason(),
                s.getSubmittedAt(),
                s.getFinalizedAt(),
                items,
                evalDtos,
                avgScore
            ));
        }
        return out;
    }

    private EvaluationDto mapEvaluation(
        Evaluation e,
        Map<UUID, EvaluationCriterion> criterionMap,
        List<EvaluationScore> scores,
        Map<UUID, UserProfile> evaluatorProfiles,
        boolean maskEvaluatorIdentity,
        int blindIndex
    ) {
        UserProfile p = maskEvaluatorIdentity ? null : evaluatorProfiles.get(e.getEvaluatorId());
        List<CriterionScoreDto> scoreDtos = scores.stream().map(sc -> {
            EvaluationCriterion c = criterionMap.get(sc.getCriterionId());
            return new CriterionScoreDto(
                sc.getCriterionId(),
                c != null ? c.getName() : "Criterion",
                c != null ? c.getMaxScore() : 10,
                c != null ? c.getWeightPercent() : 0,
                sc.getScore(),
                sc.getComment()
            );
        }).toList();
        return new EvaluationDto(
            e.getId(),
            maskEvaluatorIdentity ? null : e.getEvaluatorId(),
            maskEvaluatorIdentity ? ("Blind Evaluator #" + blindIndex) : (p != null ? p.getDisplayName() : "Evaluator"),
            e.getWeightedScore(),
            e.getFeedback(),
            e.isFeedbackReleased(),
            e.getRecommendation(),
            scoreDtos,
            e.getCreatedAt()
        );
    }
}
