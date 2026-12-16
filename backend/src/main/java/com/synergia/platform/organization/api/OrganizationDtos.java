package com.synergia.platform.organization.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class OrganizationDtos {

    private OrganizationDtos() {}

    public record CreateOrganizationRequest(
        @NotBlank(message = "Organization name is required.")
        @Size(min = 2, max = 160)
        String name,

        @Pattern(regexp = "^[a-z0-9][a-z0-9\\-]{1,100}$", message = "Slug must be lowercase alphanumeric and hyphens.")
        String slug,

        @Size(max = 4000)
        String description,

        @NotBlank(message = "Organization type is required.")
        @Pattern(regexp = "NONPROFIT|STARTUP|UNIVERSITY|CIVIC|COMMUNITY|ENTERPRISE")
        String orgType,

        @Size(max = 512)
        String website,

        @Size(max = 512)
        String logoUrl,

        @Pattern(regexp = "PUBLIC|MEMBERS_ONLY|PRIVATE")
        String visibility
    ) {}

    public record UpdateOrganizationRequest(
        @Size(min = 2, max = 160)
        String name,

        @Size(max = 4000)
        String description,

        @Pattern(regexp = "NONPROFIT|STARTUP|UNIVERSITY|CIVIC|COMMUNITY|ENTERPRISE")
        String orgType,

        @Size(max = 512)
        String website,

        @Size(max = 512)
        String logoUrl,

        @Pattern(regexp = "PUBLIC|MEMBERS_ONLY|PRIVATE")
        String visibility
    ) {}

    public record InviteMemberRequest(
        @NotBlank(message = "Email or username is required.")
        String identifier,

        @NotBlank
        @Pattern(regexp = "ADMIN|CHALLENGE_MANAGER|MEMBER")
        String role
    ) {}

    public record UpdateMemberRoleRequest(
        @NotBlank
        @Pattern(regexp = "OWNER|ADMIN|CHALLENGE_MANAGER|MEMBER")
        String role
    ) {}

    public record OrganizationSummaryResponse(
        UUID id,
        String name,
        String slug,
        String description,
        String orgType,
        String website,
        String logoUrl,
        String visibility,
        String verificationStatus,
        String status,
        String myRole,
        long memberCount,
        boolean showcase,
        Instant createdAt
    ) {}

    public record OrganizationMemberResponse(
        UUID memberId,
        UUID userId,
        String username,
        String displayName,
        String headline,
        String role,
        Instant joinedAt
    ) {}

    public record PendingInvitationResponse(
        UUID invitationId,
        String resourceType,
        UUID resourceId,
        String resourceName,
        String intendedRole,
        String responsibilities,
        String inviterDisplayName,
        String inviteeUsernameOrEmail,
        String acceptToken,
        Instant expiresAt,
        Instant createdAt
    ) {}

    public record MyOrganizationsItem(
        UUID organizationId,
        String name,
        String slug,
        String orgType,
        String myRole,
        String verificationStatus,
        boolean showcase
    ) {}

    public record OrganizationDashboardResponse(
        OrganizationSummaryResponse organization,
        long totalChallenges,
        long publishedChallenges,
        long draftChallenges,
        long pendingReviewChallenges,
        long awaitingReviewApplications,
        long activeWorkspaces,
        long awaitingEvaluationSubmissions,
        long completedSolutions,
        List<StatusCount> applicationFunnel
    ) {
        public record StatusCount(String status, long count) {}
    }
}
