package com.synergia.platform.workspace.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "workspaces")
public class Workspace {

    @Id
    private UUID id;

    @Column(name = "challenge_id", nullable = false)
    private UUID challengeId;

    @Column(name = "team_id", nullable = false, unique = true)
    private UUID teamId;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, length = 32)
    private String status = "ACTIVE";

    @Column(name = "is_showcase", nullable = false)
    private boolean showcase;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Workspace() {}

    public Workspace(UUID id, UUID challengeId, UUID teamId, String title) {
        Instant now = Instant.now();
        this.id = id;
        this.challengeId = challengeId;
        this.teamId = teamId;
        this.title = title;
        this.status = "ACTIVE";
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getChallengeId() { return challengeId; }
    public UUID getTeamId() { return teamId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; this.updatedAt = Instant.now(); }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; this.updatedAt = Instant.now(); }
    public boolean isShowcase() { return showcase; }
    public void setShowcase(boolean showcase) { this.showcase = showcase; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
