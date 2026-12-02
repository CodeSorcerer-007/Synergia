package com.synergia.platform.team.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "team_members")
public class TeamMember {

    @Id
    private UUID id;

    @Column(name = "team_id", nullable = false)
    private UUID teamId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 32)
    private String role = "CONTRIBUTOR";

    @Column(length = 300)
    private String responsibilities;

    @Column(nullable = false, length = 32)
    private String status = "ACTIVE";

    @Column(name = "joined_at", nullable = false)
    private Instant joinedAt;

    @Column(name = "left_at")
    private Instant leftAt;

    protected TeamMember() {}

    public TeamMember(UUID id, UUID teamId, UUID userId, String role, String responsibilities) {
        this.id = id;
        this.teamId = teamId;
        this.userId = userId;
        this.role = role != null ? role : "CONTRIBUTOR";
        this.responsibilities = responsibilities;
        this.status = "ACTIVE";
        this.joinedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getTeamId() { return teamId; }
    public UUID getUserId() { return userId; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public String getResponsibilities() { return responsibilities; }
    public void setResponsibilities(String responsibilities) { this.responsibilities = responsibilities; }
    public String getStatus() { return status; }
    public Instant getJoinedAt() { return joinedAt; }
    public Instant getLeftAt() { return leftAt; }

    public void markLeft(String newStatus) {
        this.status = newStatus;
        this.leftAt = Instant.now();
    }
}
