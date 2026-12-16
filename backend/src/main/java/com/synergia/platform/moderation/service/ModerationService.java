package com.synergia.platform.moderation.service;

import com.synergia.platform.auth.repository.RefreshSessionRepository;
import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.pagination.PageResponse;
import com.synergia.platform.common.security.RateLimiterService;
import com.synergia.platform.common.security.RealtimeSessionRegistry;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.security.UserAuthStateService;
import com.synergia.platform.contribution.repository.ContributionRecordRepository;
import com.synergia.platform.discussion.repository.TaskCommentRepository;
import com.synergia.platform.impact.repository.SolutionRepository;
import com.synergia.platform.moderation.domain.Report;
import com.synergia.platform.moderation.repository.ReportRepository;
import com.synergia.platform.notification.service.NotificationService;
import com.synergia.platform.organization.repository.OrganizationMemberRepository;
import com.synergia.platform.organization.repository.OrganizationRepository;
import com.synergia.platform.team.repository.TeamMemberRepository;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Duration;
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
public class ModerationService {

    public record CreateReportRequest(
        @NotBlank @Pattern(regexp = "CHALLENGE|ORGANIZATION|PROFILE|COMMENT|SOLUTION|CONTRIBUTION") String targetType,
        @NotNull UUID targetId,
        @NotBlank @Size(min = 3, max = 120) String reason,
        @Size(max = 3000) String details
    ) {}

    public record ResolveReportRequest(
        @NotBlank @Pattern(regexp = "DISMISS|REQUEST_CHANGES|HIDE_CONTENT|RESTRICT_ACCOUNT|ESCALATE") String action,
        @NotBlank @Size(min = 5, max = 2000) String resolutionNotes
    ) {}

    public record AppealReportRequest(
        @NotBlank @Size(min = 5, max = 2000) String appealNote
    ) {}

    public record ReportAdminResponse(
        UUID id,
        UUID reporterId,
        String reporterDisplayName,
        String targetType,
        UUID targetId,
        String reason,
        String details,
        String status,
        UUID reviewerId,
        String resolutionAction,
        String resolutionNotes,
        String appealNote,
        Instant resolvedAt,
        Instant createdAt
    ) {}

    public record ReportReceiptResponse(
        UUID reportId,
        String status,
        Instant createdAt
    ) {}

    private final ReportRepository reportRepository;
    private final ChallengeRepository challengeRepository;
    private final OrganizationRepository organizationRepository;
    private final TaskCommentRepository commentRepository;
    private final SolutionRepository solutionRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final OrganizationMemberRepository organizationMemberRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final ContributionRecordRepository contributionRecordRepository;
    private final RateLimiterService rateLimiter;
    private final NotificationService notificationService;
    private final RefreshSessionRepository refreshSessionRepository;
    private final AuditService auditService;
    private final UserAuthStateService userAuthStateService;
    private final RealtimeSessionRegistry realtimeSessionRegistry;

    public ModerationService(
        ReportRepository reportRepository,
        ChallengeRepository challengeRepository,
        OrganizationRepository organizationRepository,
        TaskCommentRepository commentRepository,
        SolutionRepository solutionRepository,
        UserRepository userRepository,
        UserProfileRepository profileRepository,
        OrganizationMemberRepository organizationMemberRepository,
        TeamMemberRepository teamMemberRepository,
        ContributionRecordRepository contributionRecordRepository,
        RateLimiterService rateLimiter,
        NotificationService notificationService,
        RefreshSessionRepository refreshSessionRepository,
        AuditService auditService
    ) {
        this(
            reportRepository, challengeRepository, organizationRepository, commentRepository,
            solutionRepository, userRepository, profileRepository, organizationMemberRepository,
            teamMemberRepository, contributionRecordRepository, rateLimiter, notificationService,
            refreshSessionRepository, auditService, null, null
        );
    }

    @Autowired
    public ModerationService(
        ReportRepository reportRepository,
        ChallengeRepository challengeRepository,
        OrganizationRepository organizationRepository,
        TaskCommentRepository commentRepository,
        SolutionRepository solutionRepository,
        UserRepository userRepository,
        UserProfileRepository profileRepository,
        OrganizationMemberRepository organizationMemberRepository,
        TeamMemberRepository teamMemberRepository,
        ContributionRecordRepository contributionRecordRepository,
        RateLimiterService rateLimiter,
        NotificationService notificationService,
        RefreshSessionRepository refreshSessionRepository,
        AuditService auditService,
        UserAuthStateService userAuthStateService,
        RealtimeSessionRegistry realtimeSessionRegistry
    ) {
        this.reportRepository = reportRepository;
        this.challengeRepository = challengeRepository;
        this.organizationRepository = organizationRepository;
        this.commentRepository = commentRepository;
        this.solutionRepository = solutionRepository;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.organizationMemberRepository = organizationMemberRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.contributionRecordRepository = contributionRecordRepository;
        this.rateLimiter = rateLimiter;
        this.notificationService = notificationService;
        this.refreshSessionRepository = refreshSessionRepository;
        this.auditService = auditService;
        this.userAuthStateService = userAuthStateService;
        this.realtimeSessionRegistry = realtimeSessionRegistry;
    }

    @Transactional
    public ReportReceiptResponse createReport(UUID reporterId, CreateReportRequest req) {
        rateLimiter.checkLimit("moderation-report", reporterId.toString(), 10, Duration.ofHours(1));
        verifyReportTargetExists(req.targetType(), req.targetId());
        Report report = new Report(
            UUID.randomUUID(),
            reporterId,
            req.targetType(),
            req.targetId(),
            req.reason().trim(),
            req.details() != null ? req.details().trim() : null
        );
        reportRepository.save(report);
        auditService.record("CONTENT_REPORTED", req.targetType(), req.targetId(),
            Map.of("reportId", report.getId().toString(), "reason", report.getReason()));
        return new ReportReceiptResponse(report.getId(), report.getStatus(), report.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public PageResponse<ReportAdminResponse> listReports(String status, int page, int size) {
        PageRequest pr = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50));
        Page<Report> res = (status != null && !status.isBlank())
            ? reportRepository.findByStatusOrderByCreatedAtDesc(status, pr)
            : reportRepository.findAllByOrderByCreatedAtDesc(pr);
        List<UUID> reporterIds = res.getContent().stream().map(r -> r.getReporterId()).distinct().toList();
        Map<UUID, UserProfile> profiles = reporterIds.isEmpty()
            ? Map.of()
            : profileRepository.findByUserIdIn(reporterIds).stream()
                .collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));
        return PageResponse.from(res.map(r -> {
            UserProfile p = profiles.get(r.getReporterId());
            return new ReportAdminResponse(
                r.getId(), r.getReporterId(), p != null ? p.getDisplayName() : "User",
                r.getTargetType(), r.getTargetId(), r.getReason(), r.getDetails(), r.getStatus(),
                r.getReviewerId(), r.getResolutionAction(), r.getResolutionNotes(), r.getAppealNote(),
                r.getResolvedAt(), r.getCreatedAt()
            );
        }));
    }

    @Transactional
    public ReportAdminResponse resolveReport(UUID reportId, SynergiaUserPrincipal moderator, ResolveReportRequest req) {
        Report report = reportRepository.findById(reportId)
            .orElseThrow(() -> new ResourceNotFoundException("Report not found."));

        String newStatus = "ESCALATE".equals(req.action()) ? "ESCALATED"
            : ("DISMISS".equals(req.action()) ? "DISMISSED" : "RESOLVED");

        applyModerationEffect(report, req.action(), req.resolutionNotes().trim(), moderator);
        report.resolve(moderator.userId(), req.action(), newStatus, req.resolutionNotes().trim());
        reportRepository.save(report);

        auditService.record("MODERATION_REPORT_RESOLVED", report.getTargetType(), report.getTargetId(),
            Map.of("reportId", reportId.toString(), "action", req.action(), "status", newStatus));

        UserProfile p = profileRepository.findById(report.getReporterId()).orElse(null);
        return new ReportAdminResponse(
            report.getId(), report.getReporterId(), p != null ? p.getDisplayName() : "User",
            report.getTargetType(), report.getTargetId(), report.getReason(), report.getDetails(), report.getStatus(),
            report.getReviewerId(), report.getResolutionAction(), report.getResolutionNotes(), report.getAppealNote(),
            report.getResolvedAt(), report.getCreatedAt()
        );
    }

    @Transactional
    public void submitAppeal(UUID reportId, SynergiaUserPrincipal actor, AppealReportRequest req) {
        Report report = reportRepository.findById(reportId)
            .orElseThrow(() -> new ResourceNotFoundException("Report not found."));
        if (!canAppealReport(report, actor)) {
            throw new ForbiddenActionException("You do not have permission to appeal this report.");
        }
        if ("APPEALED".equals(report.getStatus()) || "ESCALATED".equals(report.getStatus())) {
            throw new BadRequestException("REPORT_NOT_APPEALABLE", "This report is already appealed or escalated for review.");
        }
        report.appeal(req.appealNote().trim());
        reportRepository.save(report);
        auditService.record("MODERATION_APPEAL_SUBMITTED", report.getTargetType(), report.getTargetId(),
            Map.of("reportId", reportId.toString(), "appellantId", actor.userId().toString()));
    }

    private boolean canAppealReport(Report report, SynergiaUserPrincipal actor) {
        if (actor.isModeratorOrAdmin() || report.getReporterId().equals(actor.userId())) {
            return true;
        }
        UUID targetId = report.getTargetId();
        return switch (report.getTargetType()) {
            case "PROFILE" -> profileRepository.findById(targetId)
                .map(p -> p.getUserId().equals(actor.userId()))
                .orElse(false);
            case "CHALLENGE" -> challengeRepository.findById(targetId)
                .map(c -> isChallengeOwnerOrManager(c, actor.userId()))
                .orElse(false);
            case "ORGANIZATION" -> isOrgManager(targetId, actor.userId());
            case "COMMENT" -> commentRepository.findById(targetId)
                .map(c -> c.getAuthorId().equals(actor.userId()))
                .orElse(false);
            case "SOLUTION" -> solutionRepository.findById(targetId)
                .map(sol -> sol.getPublishedBy().equals(actor.userId())
                    || teamMemberRepository.findByTeamIdAndUserIdAndStatus(sol.getTeamId(), actor.userId(), "ACTIVE").isPresent()
                    || challengeRepository.findById(sol.getChallengeId())
                        .map(c -> isChallengeOwnerOrManager(c, actor.userId())).orElse(false))
                .orElse(false);
            case "CONTRIBUTION" -> contributionRecordRepository.findById(targetId)
                .map(rec -> rec.getUserId().equals(actor.userId())
                    || challengeRepository.findById(rec.getChallengeId())
                        .map(c -> isChallengeOwnerOrManager(c, actor.userId())).orElse(false))
                .orElse(false);
            default -> false;
        };
    }

    private boolean isChallengeOwnerOrManager(Challenge c, UUID userId) {
        if (c.getOrganizationId() != null) {
            return isOrgManager(c.getOrganizationId(), userId);
        }
        return c.getCreatedBy().equals(userId);
    }

    private boolean isOrgManager(UUID orgId, UUID userId) {
        return organizationMemberRepository.findByOrganizationIdAndUserIdAndStatus(orgId, userId, "ACTIVE")
            .map(m -> List.of("OWNER", "ADMIN", "CHALLENGE_MANAGER").contains(m.getRole()))
            .orElse(false);
    }

    private void applyModerationEffect(Report report, String action, String notes, SynergiaUserPrincipal moderator) {
        switch (action) {
            case "HIDE_CONTENT" -> {
                switch (report.getTargetType()) {
                    case "CHALLENGE" -> challengeRepository.findById(report.getTargetId()).ifPresent(c -> {
                        c.setStatus("PAUSED");
                        c.setModerationNote("Hidden by moderation: " + notes);
                        challengeRepository.save(c);
                        notificationService.notifyUser(c.getCreatedBy(), "MODERATION",
                            "Challenge paused by moderation",
                            "Your challenge '" + c.getTitle() + "' was paused: " + notes,
                            "/challenges/" + c.getSlug(), Map.of("reportId", report.getId().toString()));
                    });
                    case "COMMENT" -> commentRepository.findById(report.getTargetId()).ifPresent(cm -> {
                        cm.setHidden(true);
                        commentRepository.save(cm);
                    });
                    case "SOLUTION" -> solutionRepository.findById(report.getTargetId()).ifPresent(sol -> {
                        sol.setVisibility("PRIVATE");
                        solutionRepository.save(sol);
                    });
                    case "ORGANIZATION" -> organizationRepository.findById(report.getTargetId()).ifPresent(org -> {
                        org.setVisibility("PRIVATE");
                        organizationRepository.save(org);
                    });
                    default -> {}
                }
            }
            case "REQUEST_CHANGES" -> {
                if ("CHALLENGE".equals(report.getTargetType())) {
                    challengeRepository.findById(report.getTargetId()).ifPresent(c -> {
                        c.setStatus("DRAFT");
                        c.setModerationNote("Changes requested: " + notes);
                        challengeRepository.save(c);
                        notificationService.notifyUser(c.getCreatedBy(), "MODERATION",
                            "Changes requested on challenge",
                            "Moderator requested updates to '" + c.getTitle() + "': " + notes,
                            "/challenges/" + c.getSlug(), Map.of("reportId", report.getId().toString()));
                    });
                }
            }
            case "RESTRICT_ACCOUNT" -> resolveResponsibleUserId(report)
                .ifPresent(uid -> restrictUserAndRevokeSessions(uid, moderator));
            default -> {
                if (!"DISMISS".equals(action) && !"ESCALATE".equals(action)) {
                    throw new BadRequestException("Unsupported moderation action.");
                }
            }
        }
    }

    private void verifyReportTargetExists(String targetType, UUID targetId) {
        boolean exists = switch (targetType) {
            case "CHALLENGE" -> challengeRepository.existsById(targetId);
            case "ORGANIZATION" -> organizationRepository.existsById(targetId);
            case "PROFILE" -> profileRepository.existsById(targetId);
            case "COMMENT" -> commentRepository.existsById(targetId);
            case "SOLUTION" -> solutionRepository.existsById(targetId);
            case "CONTRIBUTION" -> contributionRecordRepository.existsById(targetId);
            default -> false;
        };
        if (!exists) {
            throw new ResourceNotFoundException("Reported " + targetType.toLowerCase(java.util.Locale.ROOT) + " target was not found.");
        }
    }

    private java.util.Optional<UUID> resolveResponsibleUserId(Report report) {
        UUID targetId = report.getTargetId();
        return switch (report.getTargetType()) {
            case "PROFILE" -> java.util.Optional.of(targetId);
            case "CHALLENGE" -> challengeRepository.findById(targetId).map(c -> c.getCreatedBy());
            case "ORGANIZATION" -> organizationRepository.findById(targetId).map(o -> o.getCreatedBy());
            case "COMMENT" -> commentRepository.findById(targetId).map(c -> c.getAuthorId());
            case "SOLUTION" -> solutionRepository.findById(targetId).map(s -> s.getPublishedBy());
            case "CONTRIBUTION" -> contributionRecordRepository.findById(targetId).map(cr -> cr.getUserId());
            default -> java.util.Optional.empty();
        };
    }

    private void restrictUserAndRevokeSessions(UUID userId, SynergiaUserPrincipal moderator) {
        userRepository.findById(userId).ifPresent(u -> {
            if ("PLATFORM_ADMIN".equals(u.getPlatformRole())) {
                throw new ForbiddenActionException("Platform administrator accounts cannot be restricted via moderation reports.");
            }
            if ("MODERATOR".equals(u.getPlatformRole()) && !moderator.isAdmin()) {
                throw new ForbiddenActionException("Only a platform administrator can restrict a moderator account.");
            }
            if (u.getId().equals(moderator.userId())) {
                throw new ForbiddenActionException("You cannot restrict your own account.");
            }
            u.setStatus("RESTRICTED");
            userRepository.save(u);
            refreshSessionRepository.revokeAllActiveForUser(u.getId());
            if (userAuthStateService != null) {
                userAuthStateService.revokeAllAccessTokens(u.getId());
            }
            if (realtimeSessionRegistry != null) {
                realtimeSessionRegistry.disconnectUser(u.getId(), "Account restricted by moderation.");
            }
        });
    }
}
