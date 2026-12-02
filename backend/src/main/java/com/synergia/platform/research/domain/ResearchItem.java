package com.synergia.platform.research.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "research_items")
public class ResearchItem {

    @Id
    private UUID id;

    @Column(name = "workspace_id", nullable = false)
    private UUID workspaceId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(length = 1024)
    private String url;

    @Column(name = "attachment_id")
    private UUID attachmentId;

    @Column(columnDefinition = "TEXT")
    private String summary;

    @Column(name = "source_type", nullable = false, length = 48)
    private String sourceType = "ARTICLE";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    private List<String> tags = List.of();

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "added_by", nullable = false)
    private UUID addedBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ResearchItem() {}

    public ResearchItem(
        UUID id,
        UUID workspaceId,
        String title,
        String url,
        UUID attachmentId,
        String summary,
        String sourceType,
        List<String> tags,
        String notes,
        UUID addedBy
    ) {
        Instant now = Instant.now();
        this.id = id;
        this.workspaceId = workspaceId;
        this.title = title;
        this.url = url;
        this.attachmentId = attachmentId;
        this.summary = summary;
        this.sourceType = sourceType != null ? sourceType : "ARTICLE";
        this.tags = tags != null ? tags : List.of();
        this.notes = notes;
        this.addedBy = addedBy;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getWorkspaceId() { return workspaceId; }
    public String getTitle() { return title; }
    public String getUrl() { return url; }
    public UUID getAttachmentId() { return attachmentId; }
    public String getSummary() { return summary; }
    public String getSourceType() { return sourceType; }
    public List<String> getTags() { return tags; }
    public String getNotes() { return notes; }
    public UUID getAddedBy() { return addedBy; }
    public Instant getCreatedAt() { return createdAt; }
}
