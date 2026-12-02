package com.synergia.platform.organization.api;

import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.organization.api.OrganizationDtos.*;
import com.synergia.platform.organization.service.OrganizationService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class OrganizationController {

    private final OrganizationService organizationService;

    public OrganizationController(OrganizationService organizationService) {
        this.organizationService = organizationService;
    }

    @PostMapping("/organizations")
    public ResponseEntity<OrganizationSummaryResponse> create(@Valid @RequestBody CreateOrganizationRequest req) {
        var user = SynergiaUserPrincipal.currentRequired();
        return ResponseEntity.status(HttpStatus.CREATED).body(organizationService.create(user.userId(), req));
    }

    @GetMapping("/users/me/organizations")
    public List<MyOrganizationsItem> listMine() {
        var user = SynergiaUserPrincipal.currentRequired();
        return organizationService.listMyOrganizations(user.userId());
    }

    @GetMapping("/users/me/organization-invitations")
    public List<PendingInvitationResponse> myInvitations() {
        var user = SynergiaUserPrincipal.currentRequired();
        return organizationService.listPendingForUser(user.userId());
    }

    @GetMapping("/organizations/{slug}")
    public OrganizationSummaryResponse getBySlug(@PathVariable String slug) {
        return organizationService.getBySlug(slug, SynergiaUserPrincipal.currentOptional());
    }

    @PatchMapping("/organizations/{organizationId}")
    public OrganizationSummaryResponse update(
        @PathVariable UUID organizationId,
        @Valid @RequestBody UpdateOrganizationRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return organizationService.update(organizationId, user.userId(), req);
    }

    @GetMapping("/organizations/{organizationId}/members")
    public List<OrganizationMemberResponse> listMembers(@PathVariable UUID organizationId) {
        var user = SynergiaUserPrincipal.currentRequired();
        return organizationService.listMembers(organizationId, user.userId());
    }

    @PostMapping("/organizations/{organizationId}/invitations")
    public ResponseEntity<PendingInvitationResponse> inviteMember(
        @PathVariable UUID organizationId,
        @Valid @RequestBody InviteMemberRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(organizationService.inviteMember(organizationId, user.userId(), req));
    }

    @PostMapping("/invitations/{token}/accept")
    public ResponseEntity<Void> acceptByToken(@PathVariable String token) {
        var user = SynergiaUserPrincipal.currentRequired();
        organizationService.acceptInvitationByToken(token, user.userId());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/organization-invitations/{invitationId}/accept")
    public ResponseEntity<Void> acceptById(@PathVariable UUID invitationId) {
        var user = SynergiaUserPrincipal.currentRequired();
        organizationService.acceptOrganizationInvitationById(invitationId, user.userId());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/organization-invitations/{invitationId}/decline")
    public ResponseEntity<Void> declineById(@PathVariable UUID invitationId) {
        var user = SynergiaUserPrincipal.currentRequired();
        organizationService.declineInvitationById(invitationId, user.userId());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/organizations/{organizationId}/members/{userId}")
    public OrganizationMemberResponse updateMemberRole(
        @PathVariable UUID organizationId,
        @PathVariable UUID userId,
        @Valid @RequestBody UpdateMemberRoleRequest req
    ) {
        var actor = SynergiaUserPrincipal.currentRequired();
        return organizationService.updateMemberRole(organizationId, userId, actor.userId(), req);
    }

    @DeleteMapping("/organizations/{organizationId}/members/{userId}")
    public ResponseEntity<Void> removeMember(
        @PathVariable UUID organizationId,
        @PathVariable UUID userId
    ) {
        var actor = SynergiaUserPrincipal.currentRequired();
        organizationService.removeMember(organizationId, userId, actor.userId());
        return ResponseEntity.noContent().build();
    }
}
