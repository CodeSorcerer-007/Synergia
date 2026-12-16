package com.synergia.platform.challenge.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ChallengeDtos {

    private ChallengeDtos() {}

    public record RequiredSkillInput(
        @NotBlank String skillSlug,
        @Pattern(regexp = "REQUIRED|PREFERRED") String importance
    ) {}

    public record EvaluationCriterionInput(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 500) String description,
        @Min(1) @Max(100) int maxScore,
        @Min(1) @Max(100) int weightPercent
    ) {}

    public record CreateChallengeRequest(
        UUID organizationId,

        @NotBlank(message = "Category slug is required.")
        String categorySlug,

        @NotBlank(message = "Challenge title is required.")
        @Size(min = 5, max = 200)
        String title,

        @NotBlank(message = "Summary is required.")
        @Size(min = 10, max = 400)
        String summary,

        @NotBlank(message = "Problem statement is required.")
        @Size(min = 20, max = 10000)
        String problemStatement,

        @Size(max = 8000)
        String backgroundContext,

        @NotBlank(message = "Desired outcome is required.")
        @Size(min = 10, max = 6000)
        String desiredOutcome,

        @Size(max = 6000)
        String constraintsText,

        @NotBlank(message = "Expected deliverables are required.")
        @Size(min = 10, max = 6000)
        String expectedDeliverables,

        @Size(max = 4000)
        String eligibilityRequirements,

        @NotBlank
        @Pattern(regexp = "BEGINNER|INTERMEDIATE|ADVANCED|EXPERT")
        String difficulty,

        @NotBlank
        @Pattern(regexp = "SOLO|TEAM|EITHER")
        String participationMode,

        @Pattern(regexp = "PUBLIC|ORGANIZATION|INVITE_ONLY")
        String visibility,

        boolean blindEvaluation,
        boolean allowResubmission,

        @Min(1) @Max(500)
        Integer maxParticipants,

        @Min(1) @Max(20)
        Integer maxTeamSize,

        @Size(max = 500)
        String rewardDescription,

        @Size(max = 12)
        String rewardCurrency,

        @Min(0)
        Long rewardAmountMinor,

        @Size(max = 4000)
        String rewardTerms,

        Instant applicationOpensAt,
        Instant applicationClosesAt,
        Instant startsAt,
        Instant dueAt,

        @Size(max = 10)
        List<@NotBlank @Size(max = 64) String> tags,

        @Size(max = 12)
        List<@Valid RequiredSkillInput> requiredSkills,

        @NotNull(message = "Evaluation criteria are required.")
        @Size(min = 1, max = 10)
        List<@Valid EvaluationCriterionInput> evaluationCriteria
    ) {}

    public record UpdateChallengeRequest(
        String categorySlug,
        @Size(min = 5, max = 200) String title,
        @Size(min = 10, max = 400) String summary,
        @Size(min = 20, max = 10000) String problemStatement,
        @Size(max = 8000) String backgroundContext,
        @Size(min = 10, max = 6000) String desiredOutcome,
        @Size(max = 6000) String constraintsText,
        @Size(min = 10, max = 6000) String expectedDeliverables,
        @Size(max = 4000) String eligibilityRequirements,
        @Pattern(regexp = "BEGINNER|INTERMEDIATE|ADVANCED|EXPERT") String difficulty,
        @Pattern(regexp = "SOLO|TEAM|EITHER") String participationMode,
        @Pattern(regexp = "PUBLIC|ORGANIZATION|INVITE_ONLY") String visibility,
        Boolean blindEvaluation,
        Boolean allowResubmission,
        @Min(1) @Max(500) Integer maxParticipants,
        @Min(1) @Max(20) Integer maxTeamSize,
        @Size(max = 500) String rewardDescription,
        @Size(max = 12) String rewardCurrency,
        @Min(0) Long rewardAmountMinor,
        @Size(max = 4000) String rewardTerms,
        Instant applicationOpensAt,
        Instant applicationClosesAt,
        Instant startsAt,
        Instant dueAt,
        @Size(max = 10) List<@NotBlank @Size(max = 64) String> tags,
        @Size(max = 12) List<@Valid RequiredSkillInput> requiredSkills,
        @Size(min = 1, max = 10) List<@Valid EvaluationCriterionInput> evaluationCriteria
    ) {}

    public record ChallengeStatusActionRequest(
        @Size(max = 600) String reason,
        Boolean submitForReviewOnly
    ) {}

    public record RequiredSkillDto(
        UUID skillId,
        String slug,
        String name,
        String category,
        String importance
    ) {}

    public record EvaluationCriterionDto(
        UUID id,
        String name,
        String description,
        int maxScore,
        int weightPercent,
        int sortOrder
    ) {}

    public record PublisherSummary(
        UUID organizationId,
        String organizationName,
        String organizationSlug,
        String verificationStatus,
        boolean showcase,
        UUID creatorUserId,
        String creatorDisplayName
    ) {}

    public record ChallengeCardResponse(
        UUID id,
        String slug,
        String title,
        String summary,
        String categorySlug,
        String categoryName,
        String difficulty,
        String participationMode,
        String visibility,
        String status,
        Integer maxTeamSize,
        String rewardDescription,
        String rewardCurrency,
        Long rewardAmountMinor,
        Instant applicationClosesAt,
        Instant dueAt,
        Instant publishedAt,
        int popularityScore,
        boolean showcase,
        PublisherSummary publisher,
        List<String> tags,
        List<RequiredSkillDto> requiredSkills
    ) {}

    public record ChallengeDetailResponse(
        UUID id,
        String slug,
        String title,
        String summary,
        String problemStatement,
        String backgroundContext,
        String desiredOutcome,
        String constraintsText,
        String expectedDeliverables,
        String eligibilityRequirements,
        String categorySlug,
        String categoryName,
        String difficulty,
        String participationMode,
        String visibility,
        String status,
        String moderationNote,
        boolean blindEvaluation,
        boolean allowResubmission,
        Integer maxParticipants,
        Integer maxTeamSize,
        String rewardDescription,
        String rewardCurrency,
        Long rewardAmountMinor,
        String rewardTerms,
        Instant applicationOpensAt,
        Instant applicationClosesAt,
        Instant startsAt,
        Instant dueAt,
        Instant publishedAt,
        Instant closedAt,
        int popularityScore,
        boolean showcase,
        long version,
        PublisherSummary publisher,
        List<String> tags,
        List<RequiredSkillDto> requiredSkills,
        List<EvaluationCriterionDto> evaluationCriteria,
        boolean canManage,
        String myApplicationStatus
    ) {}
}
