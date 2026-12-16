package com.synergia.platform.workspace.api;

import com.synergia.platform.team.api.TeamDtos.TeamResponse;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class WorkspaceDtos {

    private WorkspaceDtos() {}

    public record MyWorkspaceSummaryResponse(
        UUID workspaceId,
        String title,
        String status,
        UUID challengeId,
        String challengeSlug,
        String challengeTitle,
        UUID teamId,
        String teamName,
        String myRole,
        int overallProgressPercent,
        long openTaskCount,
        String nextMilestoneTitle,
        Instant nextMilestoneDueAt,
        boolean showcase,
        Instant updatedAt
    ) {}

    public record WorkspaceOverviewResponse(
        UUID id,
        String title,
        String status,
        UUID challengeId,
        String challengeSlug,
        String challengeTitle,
        String problemStatement,
        String expectedDeliverables,
        Instant challengeDueAt,
        String workspaceRole,
        boolean canWriteCollaboration,
        boolean canSubmitDeliverables,
        boolean isOrgManager,
        boolean isEvaluator,
        TeamResponse team,
        int overallProgressPercent,
        long totalActiveTasks,
        long doneTasks,
        long blockedTasks,
        List<MilestoneResponse> milestones,
        boolean showcase,
        Instant createdAt
    ) {}

    public record CreateMilestoneRequest(
        @NotBlank @Size(min = 2, max = 160) String title,
        @Size(max = 3000) String description,
        Instant dueAt,
        Integer sortOrder
    ) {}

    public record UpdateMilestoneRequest(
        @Size(min = 2, max = 160) String title,
        @Size(max = 3000) String description,
        Instant dueAt,
        @Pattern(regexp = "PLANNED|IN_PROGRESS|COMPLETED|ARCHIVED") String status,
        Integer sortOrder
    ) {}

    public record MilestoneResponse(
        UUID id,
        UUID workspaceId,
        String title,
        String description,
        Instant dueAt,
        String status,
        int sortOrder,
        long totalTasks,
        long activeTasks,
        long doneTasks,
        long cancelledTasks,
        int progressPercent,
        Instant createdAt,
        Instant updatedAt
    ) {}

    public record CreateTaskRequest(
        UUID milestoneId,
        @NotBlank @Size(min = 2, max = 200) String title,
        @Size(max = 5000) String description,
        @Pattern(regexp = "LOW|MEDIUM|HIGH|URGENT") String priority,
        UUID assigneeId,
        Instant dueAt,
        @Size(max = 8) List<@NotBlank @Size(max = 40) String> labels
    ) {}

    public record UpdateTaskRequest(
        UUID milestoneId,
        Boolean clearMilestone,
        @Size(min = 2, max = 200) String title,
        @Size(max = 5000) String description,
        @Pattern(regexp = "TODO|IN_PROGRESS|BLOCKED|IN_REVIEW|DONE|CANCELLED") String status,
        @Pattern(regexp = "LOW|MEDIUM|HIGH|URGENT") String priority,
        UUID assigneeId,
        Boolean clearAssignee,
        Instant dueAt,
        @Size(max = 8) List<@NotBlank @Size(max = 40) String> labels,
        Long expectedVersion
    ) {}

    public record TaskResponse(
        UUID id,
        UUID workspaceId,
        UUID milestoneId,
        String milestoneTitle,
        String title,
        String description,
        String status,
        String priority,
        UUID assigneeId,
        String assigneeUsername,
        String assigneeDisplayName,
        Instant dueAt,
        List<String> labels,
        UUID createdBy,
        long version,
        Instant createdAt,
        Instant updatedAt
    ) {}

    public record TaskHistoryResponse(
        UUID id,
        UUID actorId,
        String actorDisplayName,
        String fieldName,
        String oldValue,
        String newValue,
        Instant createdAt
    ) {}

    public record CreateCommentRequest(
        @NotBlank @Size(min = 1, max = 4000) String content,
        UUID parentCommentId
    ) {}

    public record CommentResponse(
        UUID id,
        UUID workspaceId,
        UUID taskId,
        UUID parentCommentId,
        UUID authorId,
        String authorUsername,
        String authorDisplayName,
        String content,
        boolean hidden,
        Instant createdAt
    ) {}

    public record CreateResearchItemRequest(
        @NotBlank @Size(min = 2, max = 200) String title,
        @Size(max = 1024) String url,
        UUID attachmentId,
        @Size(max = 3000) String summary,
        @Pattern(regexp = "ARTICLE|PAPER|DATASET|REPO|INTERVIEW|STANDARD|DOCUMENT") String sourceType,
        @Size(max = 10) List<@NotBlank @Size(max = 40) String> tags,
        @Size(max = 5000) String notes
    ) {}

    public record ResearchItemResponse(
        UUID id,
        UUID workspaceId,
        String title,
        String url,
        UUID attachmentId,
        String summary,
        String sourceType,
        List<String> tags,
        String notes,
        UUID addedBy,
        String addedByDisplayName,
        Instant createdAt
    ) {}

    public record CreateDecisionRequest(
        @NotBlank @Size(min = 3, max = 200) String title,
        @NotBlank @Size(min = 5, max = 4000) String context,
        @NotBlank @Size(min = 5, max = 4000) String decisionText,
        @Size(max = 4000) String alternativesConsidered,
        @Size(max = 4000) String consequences,
        @Pattern(regexp = "PROPOSED|ACCEPTED") String status,
        UUID supersedesDecisionId
    ) {}

    public record DecisionRecordResponse(
        UUID id,
        UUID workspaceId,
        String title,
        String context,
        String decisionText,
        String alternativesConsidered,
        String consequences,
        String status,
        UUID ownerId,
        String ownerDisplayName,
        UUID supersededById,
        Instant decidedAt,
        Instant createdAt
    ) {}

    public record ActivityEventItem(
        String kind,
        String title,
        String actorDisplayName,
        Instant timestamp
    ) {}
}
