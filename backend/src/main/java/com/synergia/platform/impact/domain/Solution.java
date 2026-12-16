package com.synergia.platform.impact.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "solutions")
public class Solution {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true, length = 160)
    private String slug;

    @Column(name = "challenge_id", nullable = false)
    private UUID challengeId;

    @Column(name = "team_id", nullable = false)
    private UUID teamId;

    @Column(name = "workspace_id", nullable = false, unique = true)
    private UUID workspaceId;

    @Column(name = "submission_id")
    private UUID submissionId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "outcome_summary", nullable = false, columnDefinition = "TEXT")
    private String outcomeSummary;

    @Column(name = "validation_notes", columnDefinition = "TEXT")
    private String validationNotes;

    @Column(name = "lessons_learned", columnDefinition = "TEXT")
    private String lessonsLearned;

    @Column(name = "future_work", columnDefinition = "TEXT")
    private String futureWork;

    @Column(name = "demo_url", length = 1024)
    private String demoUrl;

    @Column(nullable = false, length = 32)
    private String visibility = "PUBLIC";

    @Column(name = "verification_status", nullable = false, length = 32)
    private String verificationStatus = "EVIDENCE_ATTACHED";

    @Column(name = "is_sample_demo", nullable = false)
    private boolean sampleDemo;

    @Column(name = "is_showcase", nullable = false)
    private boolean showcase;

    @Column(name = "published_by", nullable = false)
    private UUID publishedBy;

    @Column(name = "confirmed_by")
    private UUID confirmedBy;

    @Column(name = "confirmed_at")
    private Instant confirmedAt;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Solution() {}

    public Solution(
        UUID id,
        String slug,
        UUID challengeId,
        UUID teamId,
        UUID workspaceId,
        UUID submissionId,
        String title,
        String outcomeSummary,
        String validationNotes,
        String lessonsLearned,
        String futureWork,
        String demoUrl,
        String visibility,
        String verificationStatus,
        boolean sampleDemo,
        UUID publishedBy
    ) {
        Instant now = Instant.now();
        this.id = id;
        this.slug = slug;
        this.challengeId = challengeId;
        this.teamId = teamId;
        this.workspaceId = workspaceId;
        this.submissionId = submissionId;
        this.title = title;
        this.outcomeSummary = outcomeSummary;
        this.validationNotes = validationNotes;
        this.lessonsLearned = lessonsLearned;
        this.futureWork = futureWork;
        this.demoUrl = demoUrl;
        this.visibility = visibility != null ? visibility : "PUBLIC";
        this.verificationStatus = verificationStatus != null ? verificationStatus : "EVIDENCE_ATTACHED";
        this.sampleDemo = sampleDemo;
        this.publishedBy = publishedBy;
        this.publishedAt = now;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public String getSlug() { return slug; }
    public UUID getChallengeId() { return challengeId; }
    public UUID getTeamId() { return teamId; }
    public UUID getWorkspaceId() { return workspaceId; }
    public UUID getSubmissionId() { return submissionId; }
    public String getTitle() { return title; }
    public String getOutcomeSummary() { return outcomeSummary; }
    public String getValidationNotes() { return validationNotes; }
    public String getLessonsLearned() { return lessonsLearned; }
    public String getFutureWork() { return futureWork; }
    public String getDemoUrl() { return demoUrl; }
    public String getVisibility() { return visibility; }
    public void setVisibility(String visibility) { this.visibility = visibility; this.updatedAt = Instant.now(); }
    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String verificationStatus) { this.verificationStatus = verificationStatus; this.updatedAt = Instant.now(); }
    public boolean isSampleDemo() { return sampleDemo; }
    public boolean isShowcase() { return showcase; }
    public void setShowcase(boolean showcase) { this.showcase = showcase; }
    public UUID getPublishedBy() { return publishedBy; }
    public UUID getConfirmedBy() { return confirmedBy; }
    public void confirmByPublisher(UUID publisherId, String status) {
        this.confirmedBy = publisherId;
        this.confirmedAt = Instant.now();
        this.verificationStatus = status;
        this.updatedAt = Instant.now();
    }
    public Instant getConfirmedAt() { return confirmedAt; }
    public Instant getPublishedAt() { return publishedAt; }
    public void setPublishedAt(Instant publishedAt) { this.publishedAt = publishedAt; }
    public Instant getCreatedAt() { return createdAt; }
}
