package com.synergia.platform.impact.service;

import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.challenge.service.ChallengeService;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ConflictException;
import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.pagination.PageResponse;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.validation.UrlValidator;
import com.synergia.platform.contribution.domain.ContributionRecord;
import com.synergia.platform.contribution.repository.ContributionRecordRepository;
import com.synergia.platform.impact.api.SolutionDtos.*;
import com.synergia.platform.impact.domain.ImpactMetric;
import com.synergia.platform.impact.domain.Solution;
import com.synergia.platform.impact.repository.ImpactMetricRepository;
import com.synergia.platform.impact.repository.SolutionRepository;
import com.synergia.platform.milestone.repository.MilestoneRepository;
import com.synergia.platform.organization.domain.Organization;
import com.synergia.platform.organization.repository.OrganizationRepository;
import com.synergia.platform.submission.domain.Submission;
import com.synergia.platform.submission.repository.SubmissionRepository;
import com.synergia.platform.team.domain.Team;
import com.synergia.platform.team.domain.TeamMember;
import com.synergia.platform.team.repository.TeamMemberRepository;
import com.synergia.platform.team.repository.TeamRepository;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
import com.synergia.platform.workspace.domain.Workspace;
import com.synergia.platform.workspace.repository.WorkspaceRepository;
import com.synergia.platform.workspace.service.WorkspaceAccessGuard;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SolutionService {

    private final SolutionRepository solutionRepository;
    private final ImpactMetricRepository metricRepository;
    private final ContributionRecordRepository contributionRepository;
    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceAccessGuard accessGuard;
    private final ChallengeRepository challengeRepository;
    private final ChallengeService challengeService;
    private final OrganizationRepository organizationRepository;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final MilestoneRepository milestoneRepository;
    private final SubmissionRepository submissionRepository;
    private final UserProfileRepository profileRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public SolutionService(
        SolutionRepository solutionRepository,
        ImpactMetricRepository metricRepository,
        ContributionRecordRepository contributionRepository,
        WorkspaceRepository workspaceRepository,
        WorkspaceAccessGuard accessGuard,
        ChallengeRepository challengeRepository,
        ChallengeService challengeService,
        OrganizationRepository organizationRepository,
        TeamRepository teamRepository,
        TeamMemberRepository teamMemberRepository,
        MilestoneRepository milestoneRepository,
        SubmissionRepository submissionRepository,
        UserProfileRepository profileRepository,
        UserRepository userRepository,
        AuditService auditService
    ) {
        this.solutionRepository = solutionRepository;
        this.metricRepository = metricRepository;
        this.contributionRepository = contributionRepository;
        this.workspaceRepository = workspaceRepository;
        this.accessGuard = accessGuard;
        this.challengeRepository = challengeRepository;
        this.challengeService = challengeService;
        this.organizationRepository = organizationRepository;
        this.teamRepository = teamRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.milestoneRepository = milestoneRepository;
        this.submissionRepository = submissionRepository;
        this.profileRepository = profileRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional
    public SolutionDetailResponse completeSolution(UUID workspaceId, SynergiaUserPrincipal actor, CompleteSolutionRequest req) {
        var ctx = accessGuard.requireReadAccess(workspaceId, actor);
        if (!"TEAM_LEAD".equals(ctx.workspaceRole()) && !ctx.isOrgManager()) {
            throw new ForbiddenActionException("Only the team lead or challenge publisher can publish a completed solution.");
        }
        if (solutionRepository.findByWorkspaceId(workspaceId).isPresent()) {
            throw new ConflictException("SOLUTION_ALREADY_EXISTS", "A solution record has already been published for this workspace.");
        }

        Submission latestSub = submissionRepository.findTopByWorkspaceIdOrderByVersionNumberDesc(workspaceId).orElse(null);
        boolean isFinalized = latestSub != null && "FINALIZED".equals(latestSub.getStatus());
        if (!isFinalized && !ctx.isOrgManager()) {
            throw new BadRequestException("SUBMISSION_NOT_FINALIZED", "An accepted and finalized submission is required before publishing a solution.");
        }

        Workspace ws = ctx.workspace();
        Challenge ch = ctx.challenge();

        boolean hasEvidence = req.impactMetrics() != null && req.impactMetrics().stream()
            .anyMatch(m -> m.evidenceUrl() != null && !m.evidenceUrl().isBlank());
        String initialStatus = ctx.isOrgManager() ? "PUBLISHER_CONFIRMED"
            : (hasEvidence ? "EVIDENCE_ATTACHED" : "SELF_REPORTED");

        UUID solId = UUID.randomUUID();
        String slug = generateUniqueSlug(req.title());
        Solution sol = new Solution(
            solId,
            slug,
            ch.getId(),
            ws.getTeamId(),
            workspaceId,
            latestSub != null ? latestSub.getId() : null,
            req.title().trim(),
            req.outcomeSummary().trim(),
            trimOrNull(req.validationNotes()),
            trimOrNull(req.lessonsLearned()),
            trimOrNull(req.futureWork()),
            UrlValidator.requireSafeHttpUrl(req.demoUrl(), "Demo URL"),
            req.visibility() != null ? req.visibility() : "PUBLIC",
            initialStatus,
            false,
            actor.userId()
        );
        if (ctx.isOrgManager()) {
            sol.confirmByPublisher(actor.userId(), "PUBLISHER_CONFIRMED");
        }
        solutionRepository.save(sol);

        if (req.impactMetrics() != null && !req.impactMetrics().isEmpty()) {
            List<ImpactMetric> metrics = new ArrayList<>();
            for (ImpactMetricInput m : req.impactMetrics()) {
                String evUrl = UrlValidator.requireSafeHttpUrl(m.evidenceUrl(), "Evidence URL");
                String mStatus = ctx.isOrgManager() ? "PUBLISHER_CONFIRMED"
                    : (evUrl != null ? "EVIDENCE_ATTACHED" : "SELF_REPORTED");
                ImpactMetric entity = new ImpactMetric(
                    UUID.randomUUID(),
                    solId,
                    m.metricName().trim(),
                    m.metricValue().trim(),
                    m.unit().trim(),
                    trimOrNull(m.baselineValue()),
                    m.measurementMethod().trim(),
                    evUrl,
                    mStatus
                );
                if (ctx.isOrgManager()) {
                    entity.updateVerification("PUBLISHER_CONFIRMED", actor.userId());
                }
                metrics.add(entity);
            }
            metricRepository.saveAll(metrics);
        }

        ws.setStatus("COMPLETED");
        workspaceRepository.save(ws);

        auditService.record("SOLUTION_PUBLISHED", "SOLUTION", solId, Map.of("workspaceId", workspaceId.toString(), "verificationStatus", initialStatus));
        return getDetail(solId, Optional.of(actor));
    }

    @Transactional
    public SolutionDetailResponse confirmSolution(UUID solutionId, SynergiaUserPrincipal actor, ConfirmSolutionRequest req) {
        Solution sol = solutionRepository.findById(solutionId)
            .orElseThrow(() -> new ResourceNotFoundException("Solution not found."));
        Challenge ch = challengeRepository.findById(sol.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));

        boolean canConfirm = actor.isAdmin() || challengeService.canUserManage(ch, actor);
        if (!canConfirm) {
            throw new ForbiddenActionException("Only the challenge publisher or platform admin can confirm solution impact.");
        }
        if (sol.isShowcase() || sol.isSampleDemo()) {
            throw new BadRequestException("SHOWCASE_IMMUTABLE", "Illustrative showcase solutions cannot be verified as real-world outcomes.");
        }

        String targetStatus = (req != null && "PLATFORM_VERIFIED".equals(req.verificationStatus()) && actor.isAdmin())
            ? "PLATFORM_VERIFIED"
            : "PUBLISHER_CONFIRMED";
        sol.confirmByPublisher(actor.userId(), targetStatus);
        solutionRepository.save(sol);

        List<ImpactMetric> metrics = metricRepository.findBySolutionIdOrderByCreatedAtAsc(solutionId);
        for (ImpactMetric m : metrics) {
            if (req == null || req.confirmedMetricIds() == null || req.confirmedMetricIds().isEmpty()
                || req.confirmedMetricIds().contains(m.getId())) {
                m.updateVerification(targetStatus, actor.userId());
            }
        }
        metricRepository.saveAll(metrics);

        auditService.record("SOLUTION_CONFIRMED", "SOLUTION", solutionId, Map.of("status", targetStatus));
        return getDetail(solutionId, Optional.of(actor));
    }

    @Transactional
    public ImpactMetricDto addImpactMetric(UUID solutionId, SynergiaUserPrincipal actor, ImpactMetricInput req) {
        Solution sol = solutionRepository.findById(solutionId)
            .orElseThrow(() -> new ResourceNotFoundException("Solution not found."));
        var ctx = accessGuard.requireReadAccess(sol.getWorkspaceId(), actor);
        if (!"TEAM_LEAD".equals(ctx.workspaceRole()) && !ctx.isOrgManager()) {
            throw new ForbiddenActionException("Only the team lead or publisher can add impact metrics.");
        }
        String evUrl = UrlValidator.requireSafeHttpUrl(req.evidenceUrl(), "Evidence URL");
        String status = ctx.isOrgManager() ? "PUBLISHER_CONFIRMED" : (evUrl != null ? "EVIDENCE_ATTACHED" : "SELF_REPORTED");
        ImpactMetric metric = new ImpactMetric(
            UUID.randomUUID(),
            solutionId,
            req.metricName().trim(),
            req.metricValue().trim(),
            req.unit().trim(),
            trimOrNull(req.baselineValue()),
            req.measurementMethod().trim(),
            evUrl,
            status
        );
        if (ctx.isOrgManager()) {
            metric.updateVerification("PUBLISHER_CONFIRMED", actor.userId());
        }
        metricRepository.save(metric);
        return toMetricDto(metric);
    }

    @Transactional(readOnly = true)
    public PageResponse<SolutionSummaryResponse> listPublic(int page, int size) {
        return listPublic(null, null, page, size);
    }

    @Transactional(readOnly = true)
    public PageResponse<SolutionSummaryResponse> listPublic(
        String q,
        String verificationStatus,
        int page,
        int size
    ) {
        String normalizedQ = (q == null || q.isBlank()) ? "" : q.trim();
        String normalizedStatus = (verificationStatus == null || verificationStatus.isBlank()
            || "ALL".equalsIgnoreCase(verificationStatus.trim()))
            ? ""
            : verificationStatus.trim();
        Page<Solution> res = solutionRepository.searchPublic(
            normalizedQ,
            normalizedStatus,
            PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 30))
        );
        List<Solution> list = res.getContent();
        if (list.isEmpty()) {
            return new PageResponse<>(List.of(), res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages(), res.hasNext(), res.hasPrevious());
        }
        Map<UUID, Challenge> chMap = challengeRepository.findByIdIn(list.stream().map(s -> s.getChallengeId()).distinct().toList())
            .stream().collect(Collectors.toMap(c -> c.getId(), Function.identity()));
        List<UUID> orgIds = chMap.values().stream().map(c -> c.getOrganizationId()).filter(java.util.Objects::nonNull).distinct().toList();
        Map<UUID, Organization> orgMap = orgIds.isEmpty() ? Map.of() :
            organizationRepository.findByIdIn(orgIds).stream().collect(Collectors.toMap(o -> o.getId(), Function.identity()));
        Map<UUID, Team> teamMap = teamRepository.findByIdIn(list.stream().map(s -> s.getTeamId()).distinct().toList())
            .stream().collect(Collectors.toMap(t -> t.getId(), Function.identity()));
        Map<UUID, List<ImpactMetric>> metricMap = metricRepository.findBySolutionIdIn(list.stream().map(s -> s.getId()).toList())
            .stream().collect(Collectors.groupingBy(m -> m.getSolutionId()));

        return PageResponse.from(res.map(s -> {
            Challenge ch = chMap.get(s.getChallengeId());
            Organization org = (ch != null && ch.getOrganizationId() != null) ? orgMap.get(ch.getOrganizationId()) : null;
            Team team = teamMap.get(s.getTeamId());
            return new SolutionSummaryResponse(
                s.getId(),
                s.getSlug(),
                s.getTitle(),
                s.getOutcomeSummary(),
                s.getChallengeId(),
                ch != null ? ch.getSlug() : "",
                ch != null ? ch.getTitle() : "Challenge",
                ch != null && ch.getCategory() != null ? ch.getCategory().getName() : "Challenge",
                org != null ? org.getName() : null,
                org != null ? org.getSlug() : null,
                team != null ? team.getName() : "Team",
                s.getVerificationStatus(),
                s.isSampleDemo() || s.isShowcase(),
                metricMap.getOrDefault(s.getId(), List.of()).stream().map(this::toMetricDto).toList(),
                s.getPublishedAt()
            );
        }));
    }

    @Transactional(readOnly = true)
    public SolutionDetailResponse getByWorkspace(UUID workspaceId, SynergiaUserPrincipal actor) {
        accessGuard.requireReadAccess(workspaceId, actor);
        Solution sol = solutionRepository.findByWorkspaceId(workspaceId)
            .orElseThrow(() -> new ResourceNotFoundException("No solution has been published for this workspace yet."));
        return getDetail(sol.getId(), Optional.of(actor));
    }

    @Transactional(readOnly = true)
    public SolutionDetailResponse getDetail(UUID solutionId, Optional<SynergiaUserPrincipal> viewer) {
        Solution sol = solutionRepository.findById(solutionId)
            .orElseThrow(() -> new ResourceNotFoundException("Solution not found."));
        return buildDetail(sol, viewer);
    }

    @Transactional(readOnly = true)
    public SolutionDetailResponse getDetailBySlug(String slug, Optional<SynergiaUserPrincipal> viewer) {
        Solution sol = solutionRepository.findBySlug(slug)
            .orElseThrow(() -> new ResourceNotFoundException("Solution not found."));
        return buildDetail(sol, viewer);
    }

    @Transactional(readOnly = true)
    public List<ContributionResponse> listContributionsForUsername(String username, Optional<SynergiaUserPrincipal> viewer) {
        UserProfile profile = profileRepository.findByUsername(username)
            .orElseThrow(() -> new ResourceNotFoundException("Builder not found."));
        User user = userRepository.findById(profile.getUserId())
            .orElseThrow(() -> new ResourceNotFoundException("Builder not found."));
        if (!"ACTIVE".equals(user.getStatus())) {
            throw new ResourceNotFoundException("Builder not found.");
        }
        boolean isOwner = viewer.map(v -> v.userId().equals(user.getId())).orElse(false);
        boolean isModOrAdmin = viewer.map(v -> v.isModeratorOrAdmin()).orElse(false);
        if ("PRIVATE".equals(profile.getVisibility()) && !isOwner && !isModOrAdmin) {
            throw new ResourceNotFoundException("Builder not found.");
        }
        if ("MEMBERS_ONLY".equals(profile.getVisibility()) && viewer.isEmpty()) {
            throw new ResourceNotFoundException("Builder not found.");
        }
        List<ContributionRecord> records = contributionRepository.findByUserIdOrderByCreatedAtDesc(profile.getUserId());
        if (records.isEmpty()) return List.of();
        Map<UUID, Challenge> chMap = challengeRepository.findByIdIn(
            records.stream().map(r -> r.getChallengeId()).distinct().toList()
        ).stream().collect(Collectors.toMap(c -> c.getId(), Function.identity()));

        return records.stream().map(r -> {
            Challenge c = chMap.get(r.getChallengeId());
            return new ContributionResponse(
                r.getId(),
                r.getUserId(),
                r.getWorkspaceId(),
                r.getChallengeId(),
                c != null ? c.getSlug() : "",
                c != null ? c.getTitle() : "Challenge",
                r.getContributionType(),
                r.getTitle(),
                r.getSummary(),
                r.getEvidenceUrl(),
                r.getVerificationStatus(),
                r.getDisputeNote(),
                r.isShowcase(),
                r.getVerifiedAt(),
                r.getCreatedAt()
            );
        }).toList();
    }

    @Transactional
    public ContributionResponse disputeContribution(UUID contributionId, SynergiaUserPrincipal actor, DisputeContributionRequest req) {
        ContributionRecord record = contributionRepository.findById(contributionId)
            .orElseThrow(() -> new ResourceNotFoundException("Contribution record not found."));
        Challenge ch = challengeRepository.findById(record.getChallengeId()).orElse(null);
        boolean authorized = record.getUserId().equals(actor.userId())
            || actor.isModeratorOrAdmin()
            || (ch != null && challengeService.canUserManage(ch, actor));
        if (!authorized) {
            throw new ForbiddenActionException("You do not have permission to dispute this contribution record.");
        }
        record.dispute(req.reason().trim());
        contributionRepository.save(record);
        auditService.record("CONTRIBUTION_DISPUTED", "CONTRIBUTION", contributionId,
            Map.of("reason", req.reason().trim(), "actorId", actor.userId().toString()));
        return new ContributionResponse(
            record.getId(), record.getUserId(), record.getWorkspaceId(), record.getChallengeId(),
            ch != null ? ch.getSlug() : "", ch != null ? ch.getTitle() : "Challenge",
            record.getContributionType(), record.getTitle(), record.getSummary(), record.getEvidenceUrl(),
            record.getVerificationStatus(), record.getDisputeNote(), record.isShowcase(), record.getVerifiedAt(), record.getCreatedAt()
        );
    }

    private SolutionDetailResponse buildDetail(Solution sol, Optional<SynergiaUserPrincipal> viewer) {
        Challenge ch = challengeRepository.findWithCategoryById(sol.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));

        boolean isMemberOrManager = viewer.map(v -> accessGuard.hasReadAccess(sol.getWorkspaceId(), v)).orElse(false);
        if (!"PUBLIC".equals(sol.getVisibility()) && !isMemberOrManager) {
            throw new ResourceNotFoundException("Solution not found.");
        }

        Organization org = ch.getOrganizationId() != null ? organizationRepository.findById(ch.getOrganizationId()).orElse(null) : null;
        Team team = teamRepository.findById(sol.getTeamId()).orElse(null);
        List<TeamMember> members = teamMemberRepository.findByTeamIdAndStatusOrderByJoinedAtAsc(sol.getTeamId(), "ACTIVE");
        Map<UUID, UserProfile> profiles = members.isEmpty() ? Map.of() :
            profileRepository.findByUserIdIn(members.stream().map(m -> m.getUserId()).distinct().toList())
                .stream().collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));

        List<SolutionTeamMemberDto> memberDtos = members.stream().map(m -> {
            UserProfile p = profiles.get(m.getUserId());
            return new SolutionTeamMemberDto(
                m.getUserId(),
                p != null ? p.getUsername() : "builder",
                p != null ? p.getDisplayName() : "Builder",
                m.getRole(),
                m.getResponsibilities()
            );
        }).toList();

        List<SolutionMilestoneDto> milestoneDtos = milestoneRepository.findByWorkspaceIdOrderBySortOrderAscCreatedAtAsc(sol.getWorkspaceId())
            .stream().map(m -> new SolutionMilestoneDto(m.getTitle(), m.getStatus(), m.getDueAt())).toList();

        Submission sub = sol.getSubmissionId() != null ? submissionRepository.findById(sol.getSubmissionId()).orElse(null) : null;
        List<ImpactMetricDto> metricDtos = metricRepository.findBySolutionIdOrderByCreatedAtAsc(sol.getId())
            .stream().map(this::toMetricDto).toList();

        boolean canConfirm = !sol.isShowcase() && !sol.isSampleDemo()
            && viewer.map(v -> v.isAdmin() || challengeService.canUserManage(ch, v)).orElse(false);

        return new SolutionDetailResponse(
            sol.getId(),
            sol.getSlug(),
            sol.getTitle(),
            sol.getOutcomeSummary(),
            sol.getValidationNotes(),
            sol.getLessonsLearned(),
            sol.getFutureWork(),
            sol.getDemoUrl(),
            sol.getVisibility(),
            sol.getVerificationStatus(),
            sol.isSampleDemo() || sol.isShowcase(),
            ch.getId(),
            ch.getSlug(),
            ch.getTitle(),
            ch.getProblemStatement(),
            org != null ? org.getName() : null,
            org != null ? org.getSlug() : null,
            sol.getWorkspaceId(),
            team != null ? team.getName() : "Team",
            memberDtos,
            milestoneDtos,
            sub != null ? sub.getFinalOutcome() : null,
            sub != null ? sub.getFinalDecisionNote() : null,
            metricDtos,
            canConfirm,
            sol.getConfirmedAt(),
            sol.getPublishedAt()
        );
    }

    private ImpactMetricDto toMetricDto(ImpactMetric m) {
        return new ImpactMetricDto(
            m.getId(),
            m.getMetricName(),
            m.getMetricValue(),
            m.getUnit(),
            m.getBaselineValue(),
            m.getMeasurementMethod(),
            m.getEvidenceUrl(),
            m.getVerificationStatus(),
            m.getConfirmedAt()
        );
    }

    private String generateUniqueSlug(String title) {
        String base = title.toLowerCase(Locale.ROOT)
            .replaceAll("[^a-z0-9]+", "-")
            .replaceAll("(^-|-$)", "");
        if (base.isBlank()) base = "solution";
        if (base.length() > 90) base = base.substring(0, 90);
        String candidate = base;
        int n = 1;
        while (solutionRepository.findBySlug(candidate).isPresent()) {
            candidate = base + "-" + (++n);
        }
        return candidate;
    }

    private String trimOrNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
