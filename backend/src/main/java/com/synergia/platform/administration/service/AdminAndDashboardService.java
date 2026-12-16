package com.synergia.platform.administration.service;

import com.synergia.platform.application.api.ApplicationDtos.ApplicationResponse;
import com.synergia.platform.application.repository.ChallengeApplicationRepository;
import com.synergia.platform.application.service.ApplicationService;
import com.synergia.platform.auth.repository.RefreshSessionRepository;
import com.synergia.platform.challenge.api.ChallengeDtos.ChallengeCardResponse;
import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.challenge.service.ChallengeService;
import com.synergia.platform.common.audit.AuditLog;
import com.synergia.platform.common.audit.AuditLogRepository;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.pagination.PageResponse;
import com.synergia.platform.common.security.RealtimeSessionRegistry;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.security.UserAuthStateService;
import com.synergia.platform.impact.api.SolutionDtos.ContributionResponse;
import com.synergia.platform.impact.repository.SolutionRepository;
import com.synergia.platform.impact.service.SolutionService;
import com.synergia.platform.moderation.repository.ReportRepository;
import com.synergia.platform.notification.repository.NotificationRepository;
import com.synergia.platform.notification.service.NotificationService;
import com.synergia.platform.organization.api.OrganizationDtos.*;
import com.synergia.platform.organization.api.OrganizationDtos.OrganizationDashboardResponse.StatusCount;
import com.synergia.platform.organization.domain.Organization;
import com.synergia.platform.organization.repository.OrganizationMemberRepository;
import com.synergia.platform.organization.repository.OrganizationRepository;
import com.synergia.platform.organization.service.OrganizationService;
import com.synergia.platform.submission.repository.SubmissionRepository;
import com.synergia.platform.team.api.TeamDtos.ChallengeRecommendationResponse;
import com.synergia.platform.team.service.MatchingService;
import com.synergia.platform.user.api.UserDtos.MyProfileResponse;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
import com.synergia.platform.user.service.UserService;
import com.synergia.platform.workspace.api.WorkspaceDtos.MyWorkspaceSummaryResponse;
import com.synergia.platform.workspace.api.WorkspaceDtos.TaskResponse;
import com.synergia.platform.workspace.domain.Workspace;
import com.synergia.platform.workspace.repository.WorkspaceRepository;
import com.synergia.platform.workspace.service.WorkspaceCollaborationService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminAndDashboardService {

    public record AdminOverviewResponse(
        long totalUsers,
        long totalOrganizations,
        long totalChallenges,
        long publishedChallenges,
        long pendingReviewChallenges,
        long openReports,
        long escalatedReports,
        long totalSolutions
    ) {}

    public record AdminUserResponse(
        UUID userId,
        String email,
        String username,
        String displayName,
        String platformRole,
        String status,
        boolean emailVerified,
        Instant createdAt
    ) {}

    public record UpdateUserAdminRequest(
        @Pattern(regexp = "USER|MODERATOR|PLATFORM_ADMIN") String platformRole,
        @Pattern(regexp = "ACTIVE|RESTRICTED|DEACTIVATED") String status
    ) {}

    public record ModerateChallengeRequest(
        @NotBlank @Pattern(regexp = "APPROVE|REJECT") String decision,
        @Size(max = 600) String note
    ) {}

    public record UpdateOrgVerificationRequest(
        @NotBlank @Pattern(regexp = "UNVERIFIED|VERIFIED") String verificationStatus
    ) {}

    public record BuilderDashboardResponse(
        MyProfileResponse profile,
        List<ChallengeRecommendationResponse> recommendations,
        List<ApplicationResponse> applications,
        List<MyWorkspaceSummaryResponse> workspaces,
        List<TaskResponse> assignedTasks,
        List<ContributionResponse> contributions,
        long unreadNotifications
    ) {}

    public record OrgWorkspaceOversightItem(
        UUID workspaceId,
        String workspaceTitle,
        UUID challengeId,
        String challengeTitle,
        String status
    ) {}

    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final OrganizationRepository organizationRepository;
    private final OrganizationMemberRepository organizationMemberRepository;
    private final OrganizationService organizationService;
    private final ChallengeRepository challengeRepository;
    private final ChallengeService challengeService;
    private final ChallengeApplicationRepository applicationRepository;
    private final ApplicationService applicationService;
    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceCollaborationService workspaceService;
    private final SubmissionRepository submissionRepository;
    private final SolutionRepository solutionRepository;
    private final SolutionService solutionService;
    private final ReportRepository reportRepository;
    private final AuditLogRepository auditLogRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;
    private final MatchingService matchingService;
    private final UserService userService;
    private final RefreshSessionRepository refreshSessionRepository;
    private final AuditService auditService;
    private final UserAuthStateService userAuthStateService;
    private final RealtimeSessionRegistry realtimeSessionRegistry;

    public AdminAndDashboardService(
        UserRepository userRepository,
        UserProfileRepository profileRepository,
        OrganizationRepository organizationRepository,
        OrganizationMemberRepository organizationMemberRepository,
        OrganizationService organizationService,
        ChallengeRepository challengeRepository,
        ChallengeService challengeService,
        ChallengeApplicationRepository applicationRepository,
        ApplicationService applicationService,
        WorkspaceRepository workspaceRepository,
        WorkspaceCollaborationService workspaceService,
        SubmissionRepository submissionRepository,
        SolutionRepository solutionRepository,
        SolutionService solutionService,
        ReportRepository reportRepository,
        AuditLogRepository auditLogRepository,
        NotificationRepository notificationRepository,
        NotificationService notificationService,
        MatchingService matchingService,
        UserService userService,
        RefreshSessionRepository refreshSessionRepository,
        AuditService auditService
    ) {
        this(
            userRepository, profileRepository, organizationRepository, organizationMemberRepository,
            organizationService, challengeRepository, challengeService, applicationRepository,
            applicationService, workspaceRepository, workspaceService, submissionRepository,
            solutionRepository, solutionService, reportRepository, auditLogRepository,
            notificationRepository, notificationService, matchingService, userService,
            refreshSessionRepository, auditService, null, null
        );
    }

    @Autowired
    public AdminAndDashboardService(
        UserRepository userRepository,
        UserProfileRepository profileRepository,
        OrganizationRepository organizationRepository,
        OrganizationMemberRepository organizationMemberRepository,
        OrganizationService organizationService,
        ChallengeRepository challengeRepository,
        ChallengeService challengeService,
        ChallengeApplicationRepository applicationRepository,
        ApplicationService applicationService,
        WorkspaceRepository workspaceRepository,
        WorkspaceCollaborationService workspaceService,
        SubmissionRepository submissionRepository,
        SolutionRepository solutionRepository,
        SolutionService solutionService,
        ReportRepository reportRepository,
        AuditLogRepository auditLogRepository,
        NotificationRepository notificationRepository,
        NotificationService notificationService,
        MatchingService matchingService,
        UserService userService,
        RefreshSessionRepository refreshSessionRepository,
        AuditService auditService,
        UserAuthStateService userAuthStateService,
        RealtimeSessionRegistry realtimeSessionRegistry
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.organizationRepository = organizationRepository;
        this.organizationMemberRepository = organizationMemberRepository;
        this.organizationService = organizationService;
        this.challengeRepository = challengeRepository;
        this.challengeService = challengeService;
        this.applicationRepository = applicationRepository;
        this.applicationService = applicationService;
        this.workspaceRepository = workspaceRepository;
        this.workspaceService = workspaceService;
        this.submissionRepository = submissionRepository;
        this.solutionRepository = solutionRepository;
        this.solutionService = solutionService;
        this.reportRepository = reportRepository;
        this.auditLogRepository = auditLogRepository;
        this.notificationRepository = notificationRepository;
        this.notificationService = notificationService;
        this.matchingService = matchingService;
        this.userService = userService;
        this.refreshSessionRepository = refreshSessionRepository;
        this.auditService = auditService;
        this.userAuthStateService = userAuthStateService;
        this.realtimeSessionRegistry = realtimeSessionRegistry;
    }

    @Transactional(readOnly = true)
    public BuilderDashboardResponse getBuilderDashboard(UUID userId) {
        MyProfileResponse me = userService.getMe(userId);
        List<ChallengeRecommendationResponse> recs = matchingService.recommendChallengesForBuilder(userId);
        List<ApplicationResponse> apps = applicationService.listMine(userId);
        List<MyWorkspaceSummaryResponse> workspaces = workspaceService.listMyWorkspaces(userId);
        List<TaskResponse> tasks = workspaceService.listMyAssignedTasks(userId);
        List<ContributionResponse> contributions = solutionService.listContributionsForUsername(
            me.username(),
            java.util.Optional.of(new SynergiaUserPrincipal(userId, me.email(), me.platformRole()))
        );
        long unread = notificationRepository.countByRecipientIdAndReadAtIsNull(userId);
        return new BuilderDashboardResponse(me, recs, apps, workspaces, tasks, contributions, unread);
    }

    @Transactional(readOnly = true)
    public OrganizationDashboardResponse getOrganizationDashboard(UUID orgId, SynergiaUserPrincipal actor) {
        Organization org = organizationRepository.findById(orgId)
            .orElseThrow(() -> new ResourceNotFoundException("Organization not found."));
        var member = organizationService.requireOrgMembership(orgId, actor.userId());
        long memberCount = organizationMemberRepository.countByOrganizationIdAndStatus(orgId, "ACTIVE");
        var summary = organizationService.toSummary(org, member.getRole(), memberCount);

        long totalChallenges = challengeRepository.countByOrganizationId(orgId);
        long published = challengeRepository.countByOrganizationIdAndStatus(orgId, "PUBLISHED");
        long draft = challengeRepository.countByOrganizationIdAndStatus(orgId, "DRAFT");
        long pendingReview = challengeRepository.countByOrganizationIdAndStatus(orgId, "PENDING_REVIEW");
        long awaitingReviewApps = applicationRepository.countAwaitingReviewForOrganization(orgId);
        long activeWorkspaces = workspaceRepository.countActiveForOrganization(orgId);
        long awaitingEval = submissionRepository.countAwaitingEvaluationForOrganization(orgId);
        long completedSolutions = solutionRepository.countForOrganization(orgId);

        List<StatusCount> funnel = applicationRepository.countByStatusForOrganization(orgId).stream()
            .map(row -> new StatusCount(String.valueOf(row[0]), ((Number) row[1]).longValue()))
            .toList();

        return new OrganizationDashboardResponse(
            summary, totalChallenges, published, draft, pendingReview,
            awaitingReviewApps, activeWorkspaces, awaitingEval, completedSolutions, funnel
        );
    }

    @Transactional(readOnly = true)
    public List<OrgWorkspaceOversightItem> listOrganizationWorkspaces(UUID orgId, SynergiaUserPrincipal actor) {
        organizationService.requireOrgRole(orgId, actor.userId(), "OWNER", "ADMIN", "CHALLENGE_MANAGER");
        List<Workspace> workspaces = workspaceRepository.findAllForOrganization(orgId);
        if (workspaces.isEmpty()) return List.of();
        Map<UUID, Challenge> chMap = challengeRepository.findByIdIn(
            workspaces.stream().map(w -> w.getChallengeId()).distinct().toList()
        ).stream().collect(Collectors.toMap(c -> c.getId(), Function.identity()));

        return workspaces.stream().map(w -> {
            Challenge c = chMap.get(w.getChallengeId());
            return new OrgWorkspaceOversightItem(
                w.getId(), w.getTitle(), w.getChallengeId(), c != null ? c.getTitle() : "Challenge", w.getStatus()
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public AdminOverviewResponse getAdminOverview() {
        return new AdminOverviewResponse(
            userRepository.count(),
            organizationRepository.count(),
            challengeRepository.count(),
            challengeRepository.countByStatus("PUBLISHED"),
            challengeRepository.countByStatus("PENDING_REVIEW"),
            reportRepository.countByStatus("OPEN"),
            reportRepository.countByStatus("ESCALATED"),
            solutionRepository.count()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<ChallengeCardResponse> listPendingChallenges(int page, int size) {
        Page<Challenge> pending = challengeRepository.findByStatusOrderByCreatedAtAsc(
            "PENDING_REVIEW", PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50))
        );
        return PageResponse.from(challengeService.mapChallengesToCards(pending));
    }

    @Transactional
    public void decideChallengeModeration(UUID challengeId, SynergiaUserPrincipal moderator, ModerateChallengeRequest req) {
        Challenge ch = challengeRepository.findById(challengeId)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        if (!"PENDING_REVIEW".equals(ch.getStatus()) && !"PUBLISHED".equals(ch.getStatus())) {
            throw new BadRequestException("Challenge is not in a reviewable state.");
        }
        if ("APPROVE".equals(req.decision())) {
            ch.setStatus("PUBLISHED");
            if (ch.getPublishedAt() == null) ch.setPublishedAt(Instant.now());
            ch.setModerationNote(req.note() != null ? req.note().trim() : null);
            notificationService.notifyUser(ch.getCreatedBy(), "MODERATION",
                "Challenge approved: " + ch.getTitle(),
                "Your challenge '" + ch.getTitle() + "' has been approved and is now live.",
                "/challenges/" + ch.getSlug(), Map.of("challengeId", challengeId.toString()));
        } else {
            ch.setStatus("REJECTED");
            ch.setModerationNote(req.note() != null ? req.note().trim() : "Moderation review rejected this challenge.");
            notificationService.notifyUser(ch.getCreatedBy(), "MODERATION",
                "Challenge requires changes: " + ch.getTitle(),
                "Moderation feedback on '" + ch.getTitle() + "': " + ch.getModerationNote(),
                "/challenges/" + ch.getSlug(), Map.of("challengeId", challengeId.toString()));
        }
        challengeRepository.save(ch);
        auditService.record("CHALLENGE_MODERATED", "CHALLENGE", challengeId,
            Map.of("decision", req.decision(), "moderatorId", moderator.userId().toString()));
    }

    @Transactional(readOnly = true)
    public PageResponse<AuditLog> listAuditLogs(String action, String resourceType, int page, int size) {
        String a = (action == null || action.isBlank()) ? null : action.trim();
        String r = (resourceType == null || resourceType.isBlank()) ? null : resourceType.trim();
        Page<AuditLog> logs = auditLogRepository.search(a, r, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50)));
        return PageResponse.from(logs);
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminUserResponse> listUsers(int page, int size) {
        Page<User> users = userRepository.findAllByOrderByCreatedAtDesc(
            PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50))
        );
        Map<UUID, UserProfile> profiles = profileRepository.findByUserIdIn(
            users.getContent().stream().map(u -> u.getId()).toList()
        ).stream().collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));
        return PageResponse.from(users.map(u -> {
            UserProfile p = profiles.get(u.getId());
            return new AdminUserResponse(
                u.getId(), u.getEmail(), p != null ? p.getUsername() : "user", p != null ? p.getDisplayName() : "User",
                u.getPlatformRole(), u.getStatus(), u.isEmailVerified(), u.getCreatedAt()
            );
        }));
    }

    @Transactional
    public AdminUserResponse updateUserByAdmin(UUID userId, SynergiaUserPrincipal admin, UpdateUserAdminRequest req) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        String nextRole = req.platformRole() != null ? req.platformRole() : user.getPlatformRole();
        String nextStatus = req.status() != null ? req.status() : user.getStatus();

        boolean losesAdminAccess = "PLATFORM_ADMIN".equals(user.getPlatformRole())
            && "ACTIVE".equals(user.getStatus())
            && (!"PLATFORM_ADMIN".equals(nextRole) || !"ACTIVE".equals(nextStatus));

        if (admin.userId().equals(userId) && losesAdminAccess) {
            throw new BadRequestException(
                "SELF_GOVERNANCE_BLOCKED",
                "Use another active platform admin account to change your own admin role or deactivate yourself."
            );
        }

        if (losesAdminAccess && userRepository.countByPlatformRoleAndStatus("PLATFORM_ADMIN", "ACTIVE") <= 1) {
            throw new BadRequestException(
                "LAST_PLATFORM_ADMIN",
                "Cannot demote or disable the last active platform administrator."
            );
        }

        String previousRole = user.getPlatformRole();
        if (req.platformRole() != null) {
            user.setPlatformRole(req.platformRole());
        }
        if (req.status() != null) {
            user.setStatus(req.status());
        }
        userRepository.save(user);
        boolean disabled = "RESTRICTED".equals(user.getStatus()) || "DEACTIVATED".equals(user.getStatus());
        boolean roleChanged = !previousRole.equals(user.getPlatformRole());
        if (disabled) {
            refreshSessionRepository.revokeAllActiveForUser(userId);
            if (userAuthStateService != null) {
                userAuthStateService.revokeAllAccessTokens(userId);
            }
            if (realtimeSessionRegistry != null) {
                realtimeSessionRegistry.disconnectUser(userId, "Account status changed to " + user.getStatus() + ".");
            }
        } else if (roleChanged && userAuthStateService != null) {
            userAuthStateService.evictUserState(userId);
        }
        auditService.record("ADMIN_USER_UPDATED", "USER", userId,
            Map.of("platformRole", user.getPlatformRole(), "status", user.getStatus(), "adminId", admin.userId().toString()));
        UserProfile p = profileRepository.findById(userId).orElse(null);
        return new AdminUserResponse(
            user.getId(), user.getEmail(), p != null ? p.getUsername() : "user", p != null ? p.getDisplayName() : "User",
            user.getPlatformRole(), user.getStatus(), user.isEmailVerified(), user.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<OrganizationSummaryResponse> listOrganizationsAdmin(int page, int size) {
        Page<Organization> orgs = organizationRepository.findAllByOrderByCreatedAtDesc(
            PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50))
        );
        List<UUID> orgIds = orgs.getContent().stream().map(o -> o.getId()).toList();
        Map<UUID, Long> countsByOrg = orgIds.isEmpty()
            ? Map.of()
            : organizationMemberRepository.findByOrganizationIdInAndStatus(orgIds, "ACTIVE").stream()
                .collect(Collectors.groupingBy(m -> m.getOrganizationId(), Collectors.counting()));
        return PageResponse.from(orgs.map(o -> organizationService.toSummary(
            o, null, countsByOrg.getOrDefault(o.getId(), 0L)
        )));
    }

    @Transactional
    public OrganizationSummaryResponse updateOrgVerification(UUID orgId, UpdateOrgVerificationRequest req) {
        Organization org = organizationRepository.findById(orgId)
            .orElseThrow(() -> new ResourceNotFoundException("Organization not found."));
        org.setVerificationStatus(req.verificationStatus());
        organizationRepository.save(org);
        auditService.record("ADMIN_ORG_VERIFICATION_UPDATED", "ORGANIZATION", orgId,
            Map.of("verificationStatus", req.verificationStatus()));
        long count = organizationMemberRepository.countByOrganizationIdAndStatus(orgId, "ACTIVE");
        return organizationService.toSummary(org, null, count);
    }
}
