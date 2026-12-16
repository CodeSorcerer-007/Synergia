package com.synergia.platform.challenge.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "challenges")
public class Challenge {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true, length = 160)
    private String slug;

    @Column(name = "organization_id")
    private UUID organizationId;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    private ChallengeCategory category;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 400)
    private String summary;

    @Column(name = "problem_statement", nullable = false, columnDefinition = "TEXT")
    private String problemStatement;

    @Column(name = "background_context", columnDefinition = "TEXT")
    private String backgroundContext;

    @Column(name = "desired_outcome", nullable = false, columnDefinition = "TEXT")
    private String desiredOutcome;

    @Column(name = "constraints_text", columnDefinition = "TEXT")
    private String constraintsText;

    @Column(name = "expected_deliverables", nullable = false, columnDefinition = "TEXT")
    private String expectedDeliverables;

    @Column(name = "eligibility_requirements", columnDefinition = "TEXT")
    private String eligibilityRequirements;

    @Column(nullable = false, length = 32)
    private String difficulty = "INTERMEDIATE";

    @Column(name = "participation_mode", nullable = false, length = 32)
    private String participationMode = "EITHER";

    @Column(nullable = false, length = 32)
    private String visibility = "PUBLIC";

    @Column(nullable = false, length = 32)
    private String status = "DRAFT";

    @Column(name = "moderation_note", length = 600)
    private String moderationNote;

    @Column(name = "blind_evaluation", nullable = false)
    private boolean blindEvaluation;

    @Column(name = "allow_resubmission", nullable = false)
    private boolean allowResubmission = true;

    @Column(name = "max_participants")
    private Integer maxParticipants;

    @Column(name = "max_team_size")
    private Integer maxTeamSize;

    @Column(name = "reward_description", length = 500)
    private String rewardDescription;

    @Column(name = "reward_currency", length = 12)
    private String rewardCurrency;

    @Column(name = "reward_amount_minor")
    private Long rewardAmountMinor;

    @Column(name = "reward_terms", columnDefinition = "TEXT")
    private String rewardTerms;

    @Column(name = "application_opens_at")
    private Instant applicationOpensAt;

    @Column(name = "application_closes_at")
    private Instant applicationClosesAt;

    @Column(name = "starts_at")
    private Instant startsAt;

    @Column(name = "due_at")
    private Instant dueAt;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "closed_at")
    private Instant closedAt;

    @Column(name = "popularity_score", nullable = false)
    private int popularityScore;

    @Column(name = "is_showcase", nullable = false)
    private boolean showcase;

    @Version
    private long version;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Challenge() {}

    public Challenge(UUID id, String slug, UUID organizationId, UUID createdBy, ChallengeCategory category,
                     String title, String summary, String problemStatement, String desiredOutcome, String expectedDeliverables) {
        Instant now = Instant.now();
        this.id = id;
        this.slug = slug;
        this.organizationId = organizationId;
        this.createdBy = createdBy;
        this.category = category;
        this.title = title;
        this.summary = summary;
        this.problemStatement = problemStatement;
        this.desiredOutcome = desiredOutcome;
        this.expectedDeliverables = expectedDeliverables;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public String getSlug() { return slug; }
    public UUID getOrganizationId() { return organizationId; }
    public UUID getCreatedBy() { return createdBy; }
    public ChallengeCategory getCategory() { return category; }
    public void setCategory(ChallengeCategory category) { this.category = category; this.updatedAt = Instant.now(); }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; this.updatedAt = Instant.now(); }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; this.updatedAt = Instant.now(); }
    public String getProblemStatement() { return problemStatement; }
    public void setProblemStatement(String problemStatement) { this.problemStatement = problemStatement; this.updatedAt = Instant.now(); }
    public String getBackgroundContext() { return backgroundContext; }
    public void setBackgroundContext(String backgroundContext) { this.backgroundContext = backgroundContext; this.updatedAt = Instant.now(); }
    public String getDesiredOutcome() { return desiredOutcome; }
    public void setDesiredOutcome(String desiredOutcome) { this.desiredOutcome = desiredOutcome; this.updatedAt = Instant.now(); }
    public String getConstraintsText() { return constraintsText; }
    public void setConstraintsText(String constraintsText) { this.constraintsText = constraintsText; this.updatedAt = Instant.now(); }
    public String getExpectedDeliverables() { return expectedDeliverables; }
    public void setExpectedDeliverables(String expectedDeliverables) { this.expectedDeliverables = expectedDeliverables; this.updatedAt = Instant.now(); }
    public String getEligibilityRequirements() { return eligibilityRequirements; }
    public void setEligibilityRequirements(String eligibilityRequirements) { this.eligibilityRequirements = eligibilityRequirements; this.updatedAt = Instant.now(); }
    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; this.updatedAt = Instant.now(); }
    public String getParticipationMode() { return participationMode; }
    public void setParticipationMode(String participationMode) { this.participationMode = participationMode; this.updatedAt = Instant.now(); }
    public String getVisibility() { return visibility; }
    public void setVisibility(String visibility) { this.visibility = visibility; this.updatedAt = Instant.now(); }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; this.updatedAt = Instant.now(); }
    public String getModerationNote() { return moderationNote; }
    public void setModerationNote(String moderationNote) { this.moderationNote = moderationNote; this.updatedAt = Instant.now(); }
    public boolean isBlindEvaluation() { return blindEvaluation; }
    public void setBlindEvaluation(boolean blindEvaluation) { this.blindEvaluation = blindEvaluation; this.updatedAt = Instant.now(); }
    public boolean isAllowResubmission() { return allowResubmission; }
    public void setAllowResubmission(boolean allowResubmission) { this.allowResubmission = allowResubmission; this.updatedAt = Instant.now(); }
    public Integer getMaxParticipants() { return maxParticipants; }
    public void setMaxParticipants(Integer maxParticipants) { this.maxParticipants = maxParticipants; this.updatedAt = Instant.now(); }
    public Integer getMaxTeamSize() { return maxTeamSize; }
    public void setMaxTeamSize(Integer maxTeamSize) { this.maxTeamSize = maxTeamSize; this.updatedAt = Instant.now(); }
    public String getRewardDescription() { return rewardDescription; }
    public void setRewardDescription(String rewardDescription) { this.rewardDescription = rewardDescription; this.updatedAt = Instant.now(); }
    public String getRewardCurrency() { return rewardCurrency; }
    public void setRewardCurrency(String rewardCurrency) { this.rewardCurrency = rewardCurrency; this.updatedAt = Instant.now(); }
    public Long getRewardAmountMinor() { return rewardAmountMinor; }
    public void setRewardAmountMinor(Long rewardAmountMinor) { this.rewardAmountMinor = rewardAmountMinor; this.updatedAt = Instant.now(); }
    public String getRewardTerms() { return rewardTerms; }
    public void setRewardTerms(String rewardTerms) { this.rewardTerms = rewardTerms; this.updatedAt = Instant.now(); }
    public Instant getApplicationOpensAt() { return applicationOpensAt; }
    public void setApplicationOpensAt(Instant applicationOpensAt) { this.applicationOpensAt = applicationOpensAt; this.updatedAt = Instant.now(); }
    public Instant getApplicationClosesAt() { return applicationClosesAt; }
    public void setApplicationClosesAt(Instant applicationClosesAt) { this.applicationClosesAt = applicationClosesAt; this.updatedAt = Instant.now(); }
    public Instant getStartsAt() { return startsAt; }
    public void setStartsAt(Instant startsAt) { this.startsAt = startsAt; this.updatedAt = Instant.now(); }
    public Instant getDueAt() { return dueAt; }
    public void setDueAt(Instant dueAt) { this.dueAt = dueAt; this.updatedAt = Instant.now(); }
    public Instant getPublishedAt() { return publishedAt; }
    public void setPublishedAt(Instant publishedAt) { this.publishedAt = publishedAt; this.updatedAt = Instant.now(); }
    public Instant getClosedAt() { return closedAt; }
    public void setClosedAt(Instant closedAt) { this.closedAt = closedAt; this.updatedAt = Instant.now(); }
    public int getPopularityScore() { return popularityScore; }
    public void incrementPopularity(int delta) { this.popularityScore += delta; }
    public boolean isShowcase() { return showcase; }
    public void setShowcase(boolean showcase) { this.showcase = showcase; }
    public long getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
