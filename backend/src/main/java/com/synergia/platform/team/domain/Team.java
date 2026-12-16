package com.synergia.platform.team.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "teams")
public class Team {

    @Id
    private UUID id;

    @Column(name = "challenge_id", nullable = false)
    private UUID challengeId;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 600)
    private String description;

    @Column(name = "lead_user_id", nullable = false)
    private UUID leadUserId;

    @Column(nullable = false, length = 32)
    private String status = "ACTIVE";

    @Column(name = "max_size")
    private Integer maxSize;

    @Column(name = "invite_code", unique = true, length = 32)
    private String inviteCode;

    @Column(name = "is_showcase", nullable = false)
    private boolean showcase;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Team() {}

    public Team(UUID id, UUID challengeId, String name, String description, UUID leadUserId, Integer maxSize, String inviteCode) {
        Instant now = Instant.now();
        this.id = id;
        this.challengeId = challengeId;
        this.name = name;
        this.description = description;
        this.leadUserId = leadUserId;
        this.maxSize = maxSize;
        this.inviteCode = inviteCode;
        this.status = "ACTIVE";
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getChallengeId() { return challengeId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; this.updatedAt = Instant.now(); }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; this.updatedAt = Instant.now(); }
    public UUID getLeadUserId() { return leadUserId; }
    public void setLeadUserId(UUID leadUserId) { this.leadUserId = leadUserId; this.updatedAt = Instant.now(); }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; this.updatedAt = Instant.now(); }
    public Integer getMaxSize() { return maxSize; }
    public String getInviteCode() { return inviteCode; }
    public boolean isShowcase() { return showcase; }
    public void setShowcase(boolean showcase) { this.showcase = showcase; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
