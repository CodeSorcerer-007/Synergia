package com.synergia.platform.organization.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "invitations")
public class Invitation {

    @Id
    private UUID id;

    @Column(name = "resource_type", nullable = false, length = 32)
    private String resourceType;

    @Column(name = "resource_id", nullable = false)
    private UUID resourceId;

    @Column(name = "inviter_id", nullable = false)
    private UUID inviterId;

    @Column(name = "invitee_user_id")
    private UUID inviteeUserId;

    @Column(name = "invitee_email")
    private String inviteeEmail;

    @Column(name = "intended_role", nullable = false, length = 32)
    private String intendedRole;

    @Column(length = 300)
    private String responsibilities;

    @Column(name = "token_hash", nullable = false, unique = true, length = 128)
    private String tokenHash;

    @Column(nullable = false, length = 32)
    private String status = "PENDING";

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "responded_at")
    private Instant respondedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Invitation() {}

    public Invitation(
        UUID id,
        String resourceType,
        UUID resourceId,
        UUID inviterId,
        UUID inviteeUserId,
        String inviteeEmail,
        String intendedRole,
        String responsibilities,
        String tokenHash,
        Instant expiresAt
    ) {
        this.id = id;
        this.resourceType = resourceType;
        this.resourceId = resourceId;
        this.inviterId = inviterId;
        this.inviteeUserId = inviteeUserId;
        this.inviteeEmail = inviteeEmail;
        this.intendedRole = intendedRole;
        this.responsibilities = responsibilities;
        this.tokenHash = tokenHash;
        this.expiresAt = expiresAt;
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getResourceType() { return resourceType; }
    public UUID getResourceId() { return resourceId; }
    public UUID getInviterId() { return inviterId; }
    public UUID getInviteeUserId() { return inviteeUserId; }
    public String getInviteeEmail() { return inviteeEmail; }
    public String getIntendedRole() { return intendedRole; }
    public String getResponsibilities() { return responsibilities; }
    public String getTokenHash() { return tokenHash; }
    public String getStatus() { return status; }
    public Instant getExpiresAt() { return expiresAt; }
    public Instant getCreatedAt() { return createdAt; }

    public boolean isExpired() { return Instant.now().isAfter(expiresAt); }

    public void accept() {
        this.status = "ACCEPTED";
        this.respondedAt = Instant.now();
    }

    public void decline() {
        this.status = "DECLINED";
        this.respondedAt = Instant.now();
    }

    public void revoke() {
        this.status = "REVOKED";
        this.respondedAt = Instant.now();
    }
}
