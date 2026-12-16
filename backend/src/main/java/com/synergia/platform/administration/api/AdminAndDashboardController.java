package com.synergia.platform.administration.api;

import com.synergia.platform.administration.service.AdminAndDashboardService;
import com.synergia.platform.administration.service.AdminAndDashboardService.*;
import com.synergia.platform.challenge.api.ChallengeDtos.ChallengeCardResponse;
import com.synergia.platform.common.audit.AuditLog;
import com.synergia.platform.common.pagination.PageResponse;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.organization.api.OrganizationDtos.OrganizationDashboardResponse;
import com.synergia.platform.organization.api.OrganizationDtos.OrganizationSummaryResponse;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class AdminAndDashboardController {

    private final AdminAndDashboardService service;

    public AdminAndDashboardController(AdminAndDashboardService service) {
        this.service = service;
    }

    @GetMapping("/users/me/dashboard")
    public BuilderDashboardResponse builderDashboard() {
        return service.getBuilderDashboard(SynergiaUserPrincipal.currentRequired().userId());
    }

    @GetMapping("/organizations/{organizationId}/dashboard")
    public OrganizationDashboardResponse organizationDashboard(@PathVariable UUID organizationId) {
        return service.getOrganizationDashboard(organizationId, SynergiaUserPrincipal.currentRequired());
    }

    @GetMapping("/organizations/{organizationId}/workspaces")
    public List<OrgWorkspaceOversightItem> organizationWorkspaces(@PathVariable UUID organizationId) {
        return service.listOrganizationWorkspaces(organizationId, SynergiaUserPrincipal.currentRequired());
    }

    @GetMapping("/admin/overview")
    public AdminOverviewResponse adminOverview() {
        return service.getAdminOverview();
    }

    @GetMapping("/admin/challenges/pending")
    public PageResponse<ChallengeCardResponse> pendingChallenges(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return service.listPendingChallenges(page, size);
    }

    @PostMapping("/admin/challenges/{challengeId}/decide")
    public Map<String, Object> decideChallenge(
        @PathVariable UUID challengeId,
        @Valid @RequestBody ModerateChallengeRequest req
    ) {
        service.decideChallengeModeration(challengeId, SynergiaUserPrincipal.currentRequired(), req);
        return Map.of("updated", true);
    }

    @GetMapping("/admin/audit-logs")
    @PreAuthorize("hasRole('PLATFORM_ADMIN')")
    public PageResponse<AuditLog> auditLogs(
        @RequestParam(required = false) String action,
        @RequestParam(required = false) String resourceType,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "25") int size
    ) {
        return service.listAuditLogs(action, resourceType, page, size);
    }

    @GetMapping("/admin/users")
    @PreAuthorize("hasRole('PLATFORM_ADMIN')")
    public PageResponse<AdminUserResponse> listUsers(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "25") int size
    ) {
        return service.listUsers(page, size);
    }

    @PatchMapping("/admin/users/{userId}")
    @PreAuthorize("hasRole('PLATFORM_ADMIN')")
    public AdminUserResponse updateUser(
        @PathVariable UUID userId,
        @Valid @RequestBody UpdateUserAdminRequest req
    ) {
        return service.updateUserByAdmin(userId, SynergiaUserPrincipal.currentRequired(), req);
    }

    @GetMapping("/admin/organizations")
    @PreAuthorize("hasRole('PLATFORM_ADMIN')")
    public PageResponse<OrganizationSummaryResponse> listOrganizations(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "25") int size
    ) {
        return service.listOrganizationsAdmin(page, size);
    }

    @PatchMapping("/admin/organizations/{organizationId}/verification")
    @PreAuthorize("hasRole('PLATFORM_ADMIN')")
    public OrganizationSummaryResponse verifyOrg(
        @PathVariable UUID organizationId,
        @Valid @RequestBody UpdateOrgVerificationRequest req
    ) {
        return service.updateOrgVerification(organizationId, req);
    }
}
