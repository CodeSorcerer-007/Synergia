package com.synergia.platform.evaluation.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "evaluator_assignments")
public class EvaluatorAssignment {

    @Id
    private UUID id;

    @Column(name = "challenge_id", nullable = false)
    private UUID challengeId;

    @Column(name = "workspace_id")
    private UUID workspaceId;

    @Column(name = "evaluator_id", nullable = false)
    private UUID evaluatorId;

    @Column(name = "assigned_by", nullable = false)
    private UUID assignedBy;

    @Column(nullable = false, length = 32)
    private String status = "ASSIGNED";

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected EvaluatorAssignment() {}

    public EvaluatorAssignment(UUID id, UUID challengeId, UUID workspaceId, UUID evaluatorId, UUID assignedBy) {
        this.id = id;
        this.challengeId = challengeId;
        this.workspaceId = workspaceId;
        this.evaluatorId = evaluatorId;
        this.assignedBy = assignedBy;
        this.status = "ASSIGNED";
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getChallengeId() { return challengeId; }
    public UUID getWorkspaceId() { return workspaceId; }
    public UUID getEvaluatorId() { return evaluatorId; }
    public UUID getAssignedBy() { return assignedBy; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
}
