package com.synergia.platform.discussion.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "task_comments")
public class TaskComment {

    @Id
    private UUID id;

    @Column(name = "workspace_id", nullable = false)
    private UUID workspaceId;

    @Column(name = "task_id")
    private UUID taskId;

    @Column(name = "author_id", nullable = false)
    private UUID authorId;

    @Column(name = "parent_comment_id")
    private UUID parentCommentId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(nullable = false)
    private boolean hidden;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected TaskComment() {}

    public TaskComment(UUID id, UUID workspaceId, UUID taskId, UUID authorId, UUID parentCommentId, String content) {
        Instant now = Instant.now();
        this.id = id;
        this.workspaceId = workspaceId;
        this.taskId = taskId;
        this.authorId = authorId;
        this.parentCommentId = parentCommentId;
        this.content = content;
        this.hidden = false;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getWorkspaceId() { return workspaceId; }
    public UUID getTaskId() { return taskId; }
    public UUID getAuthorId() { return authorId; }
    public UUID getParentCommentId() { return parentCommentId; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; this.updatedAt = Instant.now(); }
    public boolean isHidden() { return hidden; }
    public void setHidden(boolean hidden) { this.hidden = hidden; this.updatedAt = Instant.now(); }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
