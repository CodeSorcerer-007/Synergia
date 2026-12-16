package com.synergia.platform.impact.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class SolutionDtos {

    private SolutionDtos() {}

    public record ImpactMetricInput(
        @NotBlank @Size(min = 2, max = 120) String metricName,
        @NotBlank @Size(min = 1, max = 80) String metricValue,
        @NotBlank @Size(min = 1, max = 48) String unit,
        @Size(max = 80) String baselineValue,
        @NotBlank @Size(min = 5, max = 300) String measurementMethod,
        @Size(max = 1024) String evidenceUrl
    ) {}

    public record CompleteSolutionRequest(
        @NotBlank @Size(min = 4, max = 200) String title,
        @NotBlank @Size(min = 20, max = 6000) String outcomeSummary,
        @Size(max = 4000) String validationNotes,
        @Size(max = 4000) String lessonsLearned,
        @Size(max = 4000) String futureWork,
        @Size(max = 1024) String demoUrl,
        @Pattern(regexp = "PUBLIC|ORGANIZATION|PRIVATE") String visibility,
        @Size(max = 12) List<@Valid ImpactMetricInput> impactMetrics
    ) {}

    public record ConfirmSolutionRequest(
        @Pattern(regexp = "PUBLISHER_CONFIRMED|PLATFORM_VERIFIED") String verificationStatus,
        List<UUID> confirmedMetricIds
    ) {}

    public record DisputeContributionRequest(
        @NotBlank @Size(min = 5, max = 500) String reason
    ) {}

    public record ImpactMetricDto(
        UUID id,
        String metricName,
        String metricValue,
        String unit,
        String baselineValue,
        String measurementMethod,
        String evidenceUrl,
        String verificationStatus,
        Instant confirmedAt
    ) {}

    public record SolutionTeamMemberDto(
        UUID userId,
        String username,
        String displayName,
        String role,
        String responsibilities
    ) {}

    public record SolutionMilestoneDto(
        String title,
        String status,
        Instant dueAt
    ) {}

    public record SolutionSummaryResponse(
        UUID id,
        String slug,
        String title,
        String outcomeSummary,
        UUID challengeId,
        String challengeSlug,
        String challengeTitle,
        String categoryName,
        String organizationName,
        String organizationSlug,
        String teamName,
        String verificationStatus,
        boolean sampleDemo,
        List<ImpactMetricDto> impactMetrics,
        Instant publishedAt
    ) {
        public boolean isShowcase() {
            return sampleDemo;
        }
    }

    public record SolutionDetailResponse(
        UUID id,
        String slug,
        String title,
        String outcomeSummary,
        String validationNotes,
        String lessonsLearned,
        String futureWork,
        String demoUrl,
        String visibility,
        String verificationStatus,
        boolean sampleDemo,
        UUID challengeId,
        String challengeSlug,
        String challengeTitle,
        String originalProblemStatement,
        String organizationName,
        String organizationSlug,
        UUID workspaceId,
        String teamName,
        List<SolutionTeamMemberDto> teamMembers,
        List<SolutionMilestoneDto> milestones,
        String evaluationOutcome,
        String evaluationNote,
        List<ImpactMetricDto> impactMetrics,
        boolean canPublisherConfirm,
        Instant confirmedAt,
        Instant publishedAt
    ) {
        public boolean isShowcase() {
            return sampleDemo;
        }
    }

    public record ContributionResponse(
        UUID id,
        UUID userId,
        UUID workspaceId,
        UUID challengeId,
        String challengeSlug,
        String challengeTitle,
        String contributionType,
        String title,
        String summary,
        String evidenceUrl,
        String verificationStatus,
        String disputeNote,
        boolean showcase,
        Instant verifiedAt,
        Instant createdAt
    ) {}
}
