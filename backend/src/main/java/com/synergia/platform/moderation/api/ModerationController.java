package com.synergia.platform.moderation.api;

import com.synergia.platform.common.pagination.PageResponse;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.moderation.service.ModerationService;
import com.synergia.platform.moderation.service.ModerationService.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class ModerationController {

    private final ModerationService moderationService;

    public ModerationController(ModerationService moderationService) {
        this.moderationService = moderationService;
    }

    public record ChallengeReportPayload(
        @Size(max = 120) String reason,
        @Size(max = 2000) String details
    ) {}

    @PostMapping("/reports")
    public ResponseEntity<ReportReceiptResponse> createReport(@Valid @RequestBody CreateReportRequest req) {
        var user = SynergiaUserPrincipal.currentRequired();
        return ResponseEntity.status(HttpStatus.CREATED).body(moderationService.createReport(user.userId(), req));
    }

    @PostMapping("/challenges/{challengeId}/report")
    public ResponseEntity<ReportReceiptResponse> reportChallenge(
        @PathVariable UUID challengeId,
        @Valid @RequestBody(required = false) ChallengeReportPayload payload
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        String reason = payload != null && payload.reason() != null && !payload.reason().isBlank()
            ? payload.reason() : "Policy or safety concern";
        return ResponseEntity.status(HttpStatus.CREATED).body(moderationService.createReport(
            user.userId(),
            new CreateReportRequest("CHALLENGE", challengeId, reason, payload != null ? payload.details() : null)
        ));
    }

    @PostMapping("/reports/{reportId}/appeal")
    public ResponseEntity<Map<String, Object>> appeal(
        @PathVariable UUID reportId,
        @Valid @RequestBody AppealReportRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        moderationService.submitAppeal(reportId, user, req);
        return ResponseEntity.ok(Map.of("appealed", true));
    }

    @GetMapping("/admin/moderation/reports")
    public PageResponse<ReportAdminResponse> listReports(
        @RequestParam(required = false) String status,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return moderationService.listReports(status, page, size);
    }

    @PostMapping("/admin/moderation/reports/{reportId}/resolve")
    public ReportAdminResponse resolve(
        @PathVariable UUID reportId,
        @Valid @RequestBody ResolveReportRequest req
    ) {
        var mod = SynergiaUserPrincipal.currentRequired();
        return moderationService.resolveReport(reportId, mod, req);
    }
}
