package com.synergia.platform.application.api;

import com.synergia.platform.application.domain.ChallengeApplication.ApplicationLink;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ApplicationDtos {

    private ApplicationDtos() {}

    public record LinkInput(
        @NotBlank @Size(max = 60) String label,
        @NotBlank @Size(max = 512) String url
    ) {}

    public record SubmitApplicationRequest(
        @NotBlank(message = "Motivation is required.")
        @Size(min = 20, max = 5000, message = "Motivation must be between 20 and 5000 characters.")
        String motivation,

        @Size(max = 4000)
        String relevantExperience,

        @Size(max = 4000)
        String proposedContribution,

        @Size(max = 300)
        String availabilityNote,

        @Size(max = 6)
        @Valid
        List<LinkInput> portfolioLinks,

        UUID preferredTeamId
    ) {}

    public record ReviewDecisionRequest(
        @Size(max = 2000) String note,
        UUID targetTeamId,
        @Size(max = 120) String createTeamName
    ) {}

    public record ClarificationRequest(
        @NotBlank(message = "Clarification prompt is required.")
        @Size(min = 5, max = 2000)
        String prompt
    ) {}

    public record ClarificationResponseRequest(
        @NotBlank(message = "Response is required.")
        @Size(min = 5, max = 4000)
        String response
    ) {}

    public record ApplicationEventDto(
        UUID id,
        UUID actorId,
        String actorDisplayName,
        String eventType,
        String fromStatus,
        String toStatus,
        String note,
        Instant createdAt
    ) {}

    public record ApplicationResponse(
        UUID id,
        UUID challengeId,
        String challengeSlug,
        String challengeTitle,
        UUID applicantId,
        String applicantUsername,
        String applicantDisplayName,
        String applicantHeadline,
        String motivation,
        String relevantExperience,
        String proposedContribution,
        String availabilityNote,
        List<ApplicationLink> portfolioLinks,
        UUID preferredTeamId,
        String status,
        String clarificationPrompt,
        String clarificationResponse,
        String reviewNote,
        Instant reviewedAt,
        UUID assignedWorkspaceId,
        long version,
        Instant createdAt,
        Instant updatedAt,
        List<ApplicationEventDto> events
    ) {}
}
