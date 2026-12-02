package com.synergia.platform.evaluation.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "evaluation_scores")
public class EvaluationScore {

    @Id
    private UUID id;

    @Column(name = "evaluation_id", nullable = false)
    private UUID evaluationId;

    @Column(name = "criterion_id", nullable = false)
    private UUID criterionId;

    @Column(nullable = false)
    private int score;

    @Column(columnDefinition = "TEXT")
    private String comment;

    protected EvaluationScore() {}

    public EvaluationScore(UUID id, UUID evaluationId, UUID criterionId, int score, String comment) {
        this.id = id;
        this.evaluationId = evaluationId;
        this.criterionId = criterionId;
        this.score = score;
        this.comment = comment;
    }

    public UUID getId() { return id; }
    public UUID getEvaluationId() { return evaluationId; }
    public UUID getCriterionId() { return criterionId; }
    public int getScore() { return score; }
    public String getComment() { return comment; }
}
