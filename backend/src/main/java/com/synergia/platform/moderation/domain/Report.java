package com.synergia.platform.moderation.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "reports")
public class Report {

    @Id
    private UUID id;

    @Column(name = "reporter_id", nullable = false)
    private UUID reporterId;

    @Column(name = "target_type", nullable = false, length = 32)
    private String targetType;

    @Column(name = "target_id", nullable = false)
    private UUID targetId;

    @Column(nullable = false, length = 120)
    private String reason;

    @Column(columnDefinition = "TEXT")
    private String details;

    @Column(nullable = false, length = 32)
    private String status = "OPEN";

    @Column(name = "reviewer_id")
    private UUID reviewerId;

    @Column(name = "resolution_action", length = 48)
    private String resolutionAction;

    @Column(name = "resolution_notes", columnDefinition = "TEXT")
    private String resolutionNotes;

    @Column(name = "appeal_note", columnDefinition = "TEXT")
    private String appealNote;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Report() {}

    public Report(UUID id, UUID reporterId, String targetType, UUID targetId, String reason, String details) {
        Instant now = Instant.now();
        this.id = id;
        this.reporterId = reporterId;
        this.targetType = targetType;
        this.targetId = targetId;
        this.reason = reason;
        this.details = details;
        this.status = "OPEN";
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getReporterId() { return reporterId; }
    public String getTargetType() { return targetType; }
    public UUID getTargetId() { return targetId; }
    public String getReason() { return reason; }
    public String getDetails() { return details; }
    public String getStatus() { return status; }
    public UUID getReviewerId() { return reviewerId; }
    public String getResolutionAction() { return resolutionAction; }
    public String getResolutionNotes() { return resolutionNotes; }
    public String getAppealNote() { return appealNote; }
    public void setAppealNote(String appealNote) { this.appealNote = appealNote; this.updatedAt = Instant.now(); }

    public void appeal(String appealNote) {
        this.appealNote = appealNote;
        this.status = "APPEALED";
        this.updatedAt = Instant.now();
    }
    public Instant getResolvedAt() { return resolvedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void resolve(UUID reviewerId, String action, String status, String notes) {
        this.reviewerId = reviewerId;
        this.resolutionAction = action;
        this.status = status;
        this.resolutionNotes = notes;
        this.resolvedAt = Instant.now();
        this.updatedAt = Instant.now();
    }
}
