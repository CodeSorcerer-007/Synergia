package com.synergia.platform.challenge.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "evaluation_criteria")
public class EvaluationCriterion {

    @Id
    private UUID id;

    @Column(name = "challenge_id", nullable = false)
    private UUID challengeId;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 500)
    private String description;

    @Column(name = "max_score", nullable = false)
    private int maxScore;

    @Column(name = "weight_percent", nullable = false)
    private int weightPercent;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    protected EvaluationCriterion() {}

    public EvaluationCriterion(UUID id, UUID challengeId, String name, String description, int maxScore, int weightPercent, int sortOrder) {
        this.id = id;
        this.challengeId = challengeId;
        this.name = name;
        this.description = description;
        this.maxScore = maxScore;
        this.weightPercent = weightPercent;
        this.sortOrder = sortOrder;
    }

    public UUID getId() { return id; }
    public UUID getChallengeId() { return challengeId; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public int getMaxScore() { return maxScore; }
    public int getWeightPercent() { return weightPercent; }
    public int getSortOrder() { return sortOrder; }
}
