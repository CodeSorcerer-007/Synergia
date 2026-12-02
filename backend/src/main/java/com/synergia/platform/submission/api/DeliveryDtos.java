package com.synergia.platform.submission.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class DeliveryDtos {

    private DeliveryDtos() {}

    public record SubmissionItemInput(
        @NotBlank @Pattern(regexp = "PROTOTYPE|REPOSITORY|DOCUMENT|REPORT|DEMO|DATASET|OTHER") String itemType,
        @NotBlank @Size(min = 2, max = 200) String title,
        @Size(max = 2000) String description,
        @Size(max = 1024) String externalUrl,
        UUID attachmentId
    ) {}

    public record CreateSubmissionRequest(
        @NotBlank @Size(min = 3, max = 200) String title,
        @NotBlank @Size(min = 10, max = 6000) String summary,
        @Size(max = 1024) String demoUrl,
        @Size(max = 1024) String repoUrl,
        boolean extensionRequested,
        @Size(max = 500) String extensionReason,
        @NotNull @Size(min = 1, max = 20) @Valid List<SubmissionItemInput> items
    ) {}

    public record AssignEvaluatorRequest(
        @NotBlank String identifier,
        UUID workspaceId
    ) {}

    public record CriterionScoreInput(
        @NotNull UUID criterionId,
        @Min(0) int score,
        @Size(max = 1500) String comment
    ) {}

    public record SubmitEvaluationRequest(
        @NotNull @Size(min = 1) @Valid List<CriterionScoreInput> scores,
        @NotBlank @Size(min = 10, max = 4000) String feedback,
        @NotBlank @Pattern(regexp = "ACCEPT|ACCEPT_WITH_CONDITIONS|REQUEST_REVISION|REJECT") String recommendation,
        boolean releaseFeedbackToTeam
    ) {}

    public record RequestRevisionRequest(
        @NotBlank @Size(min = 5, max = 2000) String reason
    ) {}

    public record FinalizeSubmissionRequest(
        @NotBlank @Pattern(regexp = "ACCEPTED|ACCEPTED_WITH_CONDITIONS|NEEDS_REVISION|NOT_ACCEPTED") String outcome,
        @Size(max = 4000) String decisionNote,
        boolean releaseAllFeedback
    ) {}

    public record SubmissionItemDto(
        UUID id,
        String itemType,
        String title,
        String description,
        String externalUrl,
        UUID attachmentId
    ) {}

    public record CriterionScoreDto(
        UUID criterionId,
        String criterionName,
        int maxScore,
        int weightPercent,
        int score,
        String comment
    ) {}

    public record EvaluationDto(
        UUID id,
        UUID evaluatorId,
        String evaluatorDisplayName,
        BigDecimal weightedScore,
        String feedback,
        boolean feedbackReleased,
        String recommendation,
        List<CriterionScoreDto> scores,
        Instant createdAt
    ) {}

    public record SubmissionResponse(
        UUID id,
        UUID workspaceId,
        UUID challengeId,
        int versionNumber,
        UUID submittedBy,
        String submittedByDisplayName,
        String title,
        String summary,
        String demoUrl,
        String repoUrl,
        String status,
        String finalOutcome,
        String finalDecisionNote,
        boolean extensionRequested,
        String extensionReason,
        Instant submittedAt,
        Instant finalizedAt,
        List<SubmissionItemDto> items,
        List<EvaluationDto> evaluations,
        BigDecimal averageScore
    ) {}

    public record EvaluatorAssignmentResponse(
        UUID id,
        UUID challengeId,
        UUID workspaceId,
        UUID evaluatorId,
        String evaluatorUsername,
        String evaluatorDisplayName,
        String status,
        Instant createdAt
    ) {}
}
