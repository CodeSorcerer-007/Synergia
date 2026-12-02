package com.synergia.platform.submission.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "submissions")
public class Submission {

    @Id
    private UUID id;

    @Column(name = "workspace_id", nullable = false)
    private UUID workspaceId;

    @Column(name = "challenge_id", nullable = false)
    private UUID challengeId;

    @Column(name = "version_number", nullable = false)
    private int versionNumber;

    @Column(name = "submitted_by", nullable = false)
    private UUID submittedBy;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String summary;

    @Column(name = "demo_url", length = 1024)
    private String demoUrl;

    @Column(name = "repo_url", length = 1024)
    private String repoUrl;

    @Column(nullable = false, length = 32)
    private String status = "SUBMITTED";

    @Column(name = "final_outcome", length = 48)
    private String finalOutcome;

    @Column(name = "final_decision_note", columnDefinition = "TEXT")
    private String finalDecisionNote;

    @Column(name = "extension_requested", nullable = false)
    private boolean extensionRequested;

    @Column(name = "extension_reason", length = 500)
    private String extensionReason;

    @Column(name = "submitted_at")
    private Instant submittedAt;

    @Column(name = "finalized_at")
    private Instant finalizedAt;

    @Column(name = "finalized_by")
    private UUID finalizedBy;

    @Version
    private long version;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Submission() {}

    public Submission(
        UUID id,
        UUID workspaceId,
        UUID challengeId,
        int versionNumber,
        UUID submittedBy,
        String title,
        String summary,
        String demoUrl,
        String repoUrl,
        String status,
        boolean extensionRequested,
        String extensionReason
    ) {
        Instant now = Instant.now();
        this.id = id;
        this.workspaceId = workspaceId;
        this.challengeId = challengeId;
        this.versionNumber = versionNumber;
        this.submittedBy = submittedBy;
        this.title = title;
        this.summary = summary;
        this.demoUrl = demoUrl;
        this.repoUrl = repoUrl;
        this.status = status != null ? status : "SUBMITTED";
        this.extensionRequested = extensionRequested;
        this.extensionReason = extensionReason;
        this.submittedAt = "SUBMITTED".equals(this.status) || "RESUBMITTED".equals(this.status) ? now : null;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getWorkspaceId() { return workspaceId; }
    public UUID getChallengeId() { return challengeId; }
    public int getVersionNumber() { return versionNumber; }
    public UUID getSubmittedBy() { return submittedBy; }
    public String getTitle() { return title; }
    public String getSummary() { return summary; }
    public String getDemoUrl() { return demoUrl; }
    public String getRepoUrl() { return repoUrl; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; this.updatedAt = Instant.now(); }
    public String getFinalOutcome() { return finalOutcome; }
    public void setFinalOutcome(String finalOutcome) { this.finalOutcome = finalOutcome; this.updatedAt = Instant.now(); }
    public String getFinalDecisionNote() { return finalDecisionNote; }
    public void setFinalDecisionNote(String finalDecisionNote) { this.finalDecisionNote = finalDecisionNote; this.updatedAt = Instant.now(); }
    public boolean isExtensionRequested() { return extensionRequested; }
    public String getExtensionReason() { return extensionReason; }
    public Instant getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(Instant submittedAt) { this.submittedAt = submittedAt; }
    public Instant getFinalizedAt() { return finalizedAt; }
    public void setFinalizedAt(Instant finalizedAt) { this.finalizedAt = finalizedAt; }
    public UUID getFinalizedBy() { return finalizedBy; }
    public void setFinalizedBy(UUID finalizedBy) { this.finalizedBy = finalizedBy; }
    public long getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
