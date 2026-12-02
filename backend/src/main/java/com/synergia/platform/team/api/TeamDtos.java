package com.synergia.platform.team.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class TeamDtos {

    private TeamDtos() {}

    public record CreateTeamRequest(
        @NotNull(message = "Challenge ID is required.")
        UUID challengeId,

        @NotBlank(message = "Team name is required.")
        @Size(min = 2, max = 120)
        String name,

        @Size(max = 600)
        String description,

        @Size(max = 300)
        String responsibilities
    ) {}

    public record TeamInvitationRequest(
        @NotBlank(message = "Username or email is required.")
        String identifier,

        @Pattern(regexp = "CONTRIBUTOR|MENTOR|EVALUATOR")
        String role,

        @Size(max = 300)
        String responsibilities
    ) {}

    public record UpdateTeamMemberRequest(
        @Pattern(regexp = "TEAM_LEAD|CONTRIBUTOR|MENTOR|EVALUATOR")
        String role,

        @Size(max = 300)
        String responsibilities
    ) {}

    public record TeamMemberResponse(
        UUID id,
        UUID userId,
        String username,
        String displayName,
        String headline,
        String role,
        String responsibilities,
        String status,
        Instant joinedAt,
        Instant leftAt
    ) {}

    public record TeamResponse(
        UUID id,
        UUID challengeId,
        String challengeTitle,
        UUID workspaceId,
        String name,
        String description,
        UUID leadUserId,
        String status,
        Integer maxSize,
        String inviteCode,
        List<TeamMemberResponse> activeMembers,
        List<TeamMemberResponse> membershipHistory,
        Instant createdAt
    ) {}

    public record TeamInvitationResponse(
        UUID invitationId,
        UUID teamId,
        String teamName,
        UUID challengeId,
        String challengeTitle,
        String intendedRole,
        String responsibilities,
        String inviterDisplayName,
        Instant expiresAt,
        Instant createdAt
    ) {}

    public record ChallengeRecommendationResponse(
        UUID challengeId,
        String slug,
        String title,
        String summary,
        String categoryName,
        String difficulty,
        String participationMode,
        Instant dueAt,
        int matchScore,
        List<String> reasons
    ) {}

    public record BuilderRecommendationResponse(
        UUID userId,
        String username,
        String displayName,
        String headline,
        String availability,
        List<String> preferredRoles,
        int matchScore,
        List<String> reasons
    ) {}
}
