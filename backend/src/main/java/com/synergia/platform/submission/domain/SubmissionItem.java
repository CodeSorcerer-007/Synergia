package com.synergia.platform.submission.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "submission_items")
public class SubmissionItem {

    @Id
    private UUID id;

    @Column(name = "submission_id", nullable = false)
    private UUID submissionId;

    @Column(name = "item_type", nullable = false, length = 48)
    private String itemType;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "external_url", length = 1024)
    private String externalUrl;

    @Column(name = "attachment_id")
    private UUID attachmentId;

    protected SubmissionItem() {}

    public SubmissionItem(UUID id, UUID submissionId, String itemType, String title, String description, String externalUrl, UUID attachmentId) {
        this.id = id;
        this.submissionId = submissionId;
        this.itemType = itemType;
        this.title = title;
        this.description = description;
        this.externalUrl = externalUrl;
        this.attachmentId = attachmentId;
    }

    public UUID getId() { return id; }
    public UUID getSubmissionId() { return submissionId; }
    public String getItemType() { return itemType; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getExternalUrl() { return externalUrl; }
    public UUID getAttachmentId() { return attachmentId; }
}
