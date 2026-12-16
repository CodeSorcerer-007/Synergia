package com.synergia.platform.contribution.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "contribution_records")
public class ContributionRecord {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "workspace_id", nullable = false)
    private UUID workspaceId;

    @Column(name = "challenge_id", nullable = false)
    private UUID challengeId;

    @Column(name = "contribution_type", nullable = false, length = 48)
    private String contributionType;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(length = 600)
    private String summary;

    @Column(name = "evidence_url", length = 1024)
    private String evidenceUrl;

    @Column(name = "verification_status", nullable = false, length = 32)
    private String verificationStatus = "SELF_REPORTED";

    @Column(name = "verified_by")
    private UUID verifiedBy;

    @Column(name = "verified_at")
    private Instant verifiedAt;

    @Column(name = "dispute_note", length = 500)
    private String disputeNote;

    @Column(name = "is_showcase", nullable = false)
    private boolean showcase;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected ContributionRecord() {}

    public ContributionRecord(
        UUID id,
        UUID userId,
        UUID workspaceId,
        UUID challengeId,
        String contributionType,
        String title,
        String summary,
        String evidenceUrl,
        String verificationStatus
    ) {
        this.id = id;
        this.userId = userId;
        this.workspaceId = workspaceId;
        this.challengeId = challengeId;
        this.contributionType = contributionType;
        this.title = title;
        this.summary = summary;
        this.evidenceUrl = evidenceUrl;
        this.verificationStatus = verificationStatus != null ? verificationStatus : "SELF_REPORTED";
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public UUID getWorkspaceId() { return workspaceId; }
    public UUID getChallengeId() { return challengeId; }
    public String getContributionType() { return contributionType; }
    public String getTitle() { return title; }
    public String getSummary() { return summary; }
    public String getEvidenceUrl() { return evidenceUrl; }
    public String getVerificationStatus() { return verificationStatus; }
    public UUID getVerifiedBy() { return verifiedBy; }
    public Instant getVerifiedAt() { return verifiedAt; }
    public String getDisputeNote() { return disputeNote; }
    public boolean isShowcase() { return showcase; }
    public void setShowcase(boolean showcase) { this.showcase = showcase; }
    public Instant getCreatedAt() { return createdAt; }

    public void verify(String status, UUID actorId) {
        this.verificationStatus = status;
        this.verifiedBy = actorId;
        this.verifiedAt = Instant.now();
    }

    public void dispute(String note) {
        this.verificationStatus = "DISPUTED";
        this.disputeNote = note;
    }
}
