package com.synergia.platform.task.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "tasks")
public class Task {

    @Id
    private UUID id;

    @Column(name = "workspace_id", nullable = false)
    private UUID workspaceId;

    @Column(name = "milestone_id")
    private UUID milestoneId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, length = 32)
    private String status = "TODO";

    @Column(nullable = false, length = 24)
    private String priority = "MEDIUM";

    @Column(name = "assignee_id")
    private UUID assigneeId;

    @Column(name = "due_at")
    private Instant dueAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    private List<String> labels = List.of();

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Version
    private long version;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Task() {}

    public Task(
        UUID id,
        UUID workspaceId,
        UUID milestoneId,
        String title,
        String description,
        String priority,
        UUID assigneeId,
        Instant dueAt,
        List<String> labels,
        UUID createdBy
    ) {
        Instant now = Instant.now();
        this.id = id;
        this.workspaceId = workspaceId;
        this.milestoneId = milestoneId;
        this.title = title;
        this.description = description;
        this.status = "TODO";
        this.priority = priority != null ? priority : "MEDIUM";
        this.assigneeId = assigneeId;
        this.dueAt = dueAt;
        this.labels = labels != null ? labels : List.of();
        this.createdBy = createdBy;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getWorkspaceId() { return workspaceId; }
    public UUID getMilestoneId() { return milestoneId; }
    public void setMilestoneId(UUID milestoneId) { this.milestoneId = milestoneId; this.updatedAt = Instant.now(); }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; this.updatedAt = Instant.now(); }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; this.updatedAt = Instant.now(); }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; this.updatedAt = Instant.now(); }
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; this.updatedAt = Instant.now(); }
    public UUID getAssigneeId() { return assigneeId; }
    public void setAssigneeId(UUID assigneeId) { this.assigneeId = assigneeId; this.updatedAt = Instant.now(); }
    public Instant getDueAt() { return dueAt; }
    public void setDueAt(Instant dueAt) { this.dueAt = dueAt; this.updatedAt = Instant.now(); }
    public List<String> getLabels() { return labels; }
    public void setLabels(List<String> labels) { this.labels = labels != null ? labels : List.of(); this.updatedAt = Instant.now(); }
    public UUID getCreatedBy() { return createdBy; }
    public long getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
