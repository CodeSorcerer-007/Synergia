package com.synergia.platform.moderation.service;

import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.pagination.PageResponse;
import com.synergia.platform.common.security.RateLimiterService;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.discussion.repository.TaskCommentRepository;
import com.synergia.platform.impact.repository.SolutionRepository;
import com.synergia.platform.moderation.domain.Report;
import com.synergia.platform.moderation.repository.ReportRepository;
import com.synergia.platform.notification.service.NotificationService;
import com.synergia.platform.organization.repository.OrganizationRepository;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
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
    private final RateLimiterService rateLimiter;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public ModerationService(
        ReportRepository reportRepository,
        ChallengeRepository challengeRepository,
        OrganizationRepository organizationRepository,
        TaskCommentRepository commentRepository,
        SolutionRepository solutionRepository,
        UserRepository userRepository,
        UserProfileRepository profileRepository,
        RateLimiterService rateLimiter,
        NotificationService notificationService,
        AuditService auditService
    ) {
        this.reportRepository = reportRepository;
        this.challengeRepository = challengeRepository;
        this.organizationRepository = organizationRepository;
        this.commentRepository = commentRepository;
        this.solutionRepository = solutionRepository;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.rateLimiter = rateLimiter;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    @Transactional
    public ReportReceiptResponse createReport(UUID reporterId, CreateReportRequest req) {
        rateLimiter.checkLimit("moderation-report", reporterId.toString(), 10, Duration.ofHours(1));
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
        return PageResponse.from(res.map(r -> {
            UserProfile p = profileRepository.findById(r.getReporterId()).orElse(null);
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

        applyModerationEffect(report, req.action(), req.resolutionNotes().trim());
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
    public void submitAppeal(UUID reportId, UUID actorId, AppealReportRequest req) {
        Report report = reportRepository.findById(reportId)
            .orElseThrow(() -> new ResourceNotFoundException("Report not found."));
        report.setAppealNote(req.appealNote().trim());
        reportRepository.save(report);
        auditService.record("MODERATION_APPEAL_SUBMITTED", report.getTargetType(), report.getTargetId(),
            Map.of("reportId", reportId.toString(), "appellantId", actorId.toString()));
    }

    private void applyModerationEffect(Report report, String action, String notes) {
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
            case "RESTRICT_ACCOUNT" -> {
                if ("PROFILE".equals(report.getTargetType())) {
                    userRepository.findById(report.getTargetId()).ifPresent(u -> {
                        u.setStatus("RESTRICTED");
                        userRepository.save(u);
                    });
                } else if ("CHALLENGE".equals(report.getTargetType())) {
                    Challenge ch = challengeRepository.findById(report.getTargetId()).orElse(null);
                    if (ch != null) {
                        userRepository.findById(ch.getCreatedBy()).ifPresent(u -> {
                            u.setStatus("RESTRICTED");
                            userRepository.save(u);
                        });
                    }
                }
            }
            default -> {
                if (!"DISMISS".equals(action) && !"ESCALATE".equals(action)) {
                    throw new BadRequestException("Unsupported moderation action.");
                }
            }
        }
    }
}
