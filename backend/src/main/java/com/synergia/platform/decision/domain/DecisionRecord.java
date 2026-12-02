package com.synergia.platform.decision.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "decision_records")
public class DecisionRecord {

    @Id
    private UUID id;

    @Column(name = "workspace_id", nullable = false)
    private UUID workspaceId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String context;

    @Column(name = "decision_text", nullable = false, columnDefinition = "TEXT")
    private String decisionText;

    @Column(name = "alternatives_considered", columnDefinition = "TEXT")
    private String alternativesConsidered;

    @Column(columnDefinition = "TEXT")
    private String consequences;

    @Column(nullable = false, length = 32)
    private String status = "ACCEPTED";

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(name = "superseded_by_id")
    private UUID supersededById;

    @Column(name = "decided_at", nullable = false)
    private Instant decidedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected DecisionRecord() {}

    public DecisionRecord(
        UUID id,
        UUID workspaceId,
        String title,
        String context,
        String decisionText,
        String alternativesConsidered,
        String consequences,
        String status,
        UUID ownerId
    ) {
        Instant now = Instant.now();
        this.id = id;
        this.workspaceId = workspaceId;
        this.title = title;
        this.context = context;
        this.decisionText = decisionText;
        this.alternativesConsidered = alternativesConsidered;
        this.consequences = consequences;
        this.status = status != null ? status : "ACCEPTED";
        this.ownerId = ownerId;
        this.decidedAt = now;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getWorkspaceId() { return workspaceId; }
    public String getTitle() { return title; }
    public String getContext() { return context; }
    public String getDecisionText() { return decisionText; }
    public String getAlternativesConsidered() { return alternativesConsidered; }
    public String getConsequences() { return consequences; }
    public String getStatus() { return status; }
    public UUID getOwnerId() { return ownerId; }
    public UUID getSupersededById() { return supersededById; }
    public Instant getDecidedAt() { return decidedAt; }
    public Instant getCreatedAt() { return createdAt; }

    public void markSupersededBy(UUID newDecisionId) {
        this.status = "SUPERSEDED";
        this.supersededById = newDecisionId;
        this.updatedAt = Instant.now();
    }
}
