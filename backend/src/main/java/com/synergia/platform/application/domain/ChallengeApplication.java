package com.synergia.platform.application.domain;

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
@Table(name = "challenge_applications")
public class ChallengeApplication {

    public record ApplicationLink(String label, String url) {}

    @Id
    private UUID id;

    @Column(name = "challenge_id", nullable = false)
    private UUID challengeId;

    @Column(name = "applicant_id", nullable = false)
    private UUID applicantId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String motivation;

    @Column(name = "relevant_experience", columnDefinition = "TEXT")
    private String relevantExperience;

    @Column(name = "proposed_contribution", columnDefinition = "TEXT")
    private String proposedContribution;

    @Column(name = "availability_note", length = 300)
    private String availabilityNote;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "portfolio_links", columnDefinition = "jsonb", nullable = false)
    private List<ApplicationLink> portfolioLinks = List.of();

    @Column(name = "preferred_team_id")
    private UUID preferredTeamId;

    @Column(nullable = false, length = 32)
    private String status = "SUBMITTED";

    @Column(name = "clarification_prompt", columnDefinition = "TEXT")
    private String clarificationPrompt;

    @Column(name = "clarification_response", columnDefinition = "TEXT")
    private String clarificationResponse;

    @Column(name = "reviewer_id")
    private UUID reviewerId;

    @Column(name = "review_note", columnDefinition = "TEXT")
    private String reviewNote;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Version
    private long version;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ChallengeApplication() {}

    public ChallengeApplication(
        UUID id,
        UUID challengeId,
        UUID applicantId,
        String motivation,
        String relevantExperience,
        String proposedContribution,
        String availabilityNote,
        List<ApplicationLink> portfolioLinks,
        UUID preferredTeamId,
        String status
    ) {
        Instant now = Instant.now();
        this.id = id;
        this.challengeId = challengeId;
        this.applicantId = applicantId;
        this.motivation = motivation;
        this.relevantExperience = relevantExperience;
        this.proposedContribution = proposedContribution;
        this.availabilityNote = availabilityNote;
        this.portfolioLinks = portfolioLinks != null ? portfolioLinks : List.of();
        this.preferredTeamId = preferredTeamId;
        this.status = status != null ? status : "SUBMITTED";
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getChallengeId() { return challengeId; }
    public UUID getApplicantId() { return applicantId; }
    public String getMotivation() { return motivation; }
    public String getRelevantExperience() { return relevantExperience; }
    public String getProposedContribution() { return proposedContribution; }
    public String getAvailabilityNote() { return availabilityNote; }
    public List<ApplicationLink> getPortfolioLinks() { return portfolioLinks; }
    public UUID getPreferredTeamId() { return preferredTeamId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; this.updatedAt = Instant.now(); }
    public String getClarificationPrompt() { return clarificationPrompt; }
    public void setClarificationPrompt(String clarificationPrompt) { this.clarificationPrompt = clarificationPrompt; this.updatedAt = Instant.now(); }
    public String getClarificationResponse() { return clarificationResponse; }
    public void setClarificationResponse(String clarificationResponse) { this.clarificationResponse = clarificationResponse; this.updatedAt = Instant.now(); }
    public UUID getReviewerId() { return reviewerId; }
    public void setReviewerId(UUID reviewerId) { this.reviewerId = reviewerId; this.updatedAt = Instant.now(); }
    public String getReviewNote() { return reviewNote; }
    public void setReviewNote(String reviewNote) { this.reviewNote = reviewNote; this.updatedAt = Instant.now(); }
    public Instant getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(Instant reviewedAt) { this.reviewedAt = reviewedAt; this.updatedAt = Instant.now(); }
    public long getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
