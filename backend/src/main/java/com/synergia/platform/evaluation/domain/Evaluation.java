package com.synergia.platform.evaluation.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "evaluations")
public class Evaluation {

    @Id
    private UUID id;

    @Column(name = "submission_id", nullable = false)
    private UUID submissionId;

    @Column(name = "evaluator_id", nullable = false)
    private UUID evaluatorId;

    @Column(nullable = false, length = 32)
    private String status = "SUBMITTED";

    @Column(name = "weighted_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal weightedScore;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String feedback;

    @Column(name = "feedback_released", nullable = false)
    private boolean feedbackReleased;

    @Column(nullable = false, length = 48)
    private String recommendation;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Evaluation() {}

    public Evaluation(
        UUID id,
        UUID submissionId,
        UUID evaluatorId,
        BigDecimal weightedScore,
        String feedback,
        boolean feedbackReleased,
        String recommendation
    ) {
        Instant now = Instant.now();
        this.id = id;
        this.submissionId = submissionId;
        this.evaluatorId = evaluatorId;
        this.status = "SUBMITTED";
        this.weightedScore = weightedScore;
        this.feedback = feedback;
        this.feedbackReleased = feedbackReleased;
        this.recommendation = recommendation;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getSubmissionId() { return submissionId; }
    public UUID getEvaluatorId() { return evaluatorId; }
    public String getStatus() { return status; }
    public BigDecimal getWeightedScore() { return weightedScore; }
    public String getFeedback() { return feedback; }
    public boolean isFeedbackReleased() { return feedbackReleased; }
    public void setFeedbackReleased(boolean feedbackReleased) { this.feedbackReleased = feedbackReleased; this.updatedAt = Instant.now(); }
    public String getRecommendation() { return recommendation; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
