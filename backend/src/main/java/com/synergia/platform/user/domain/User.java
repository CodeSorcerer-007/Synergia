package com.synergia.platform.user.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.time.Instant;
import java.util.UUID;
import org.springframework.data.domain.Persistable;

@Entity
@Table(name = "users")
public class User implements Persistable<UUID> {

    @Id
    private UUID id;

    @Transient
    private boolean isNew = true;

    @Column(nullable = false)
    private String email;

    @Column(name = "normalized_email", nullable = false, unique = true)
    private String normalizedEmail;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "platform_role", nullable = false, length = 32)
    private String platformRole;

    @Column(nullable = false, length = 32)
    private String status;

    @Column(name = "email_verified", nullable = false)
    private boolean emailVerified;

    @Column(name = "email_verification_token_hash", length = 128)
    private String emailVerificationTokenHash;

    @Column(name = "email_verification_expires_at")
    private Instant emailVerificationExpiresAt;

    @Column(name = "matching_opt_out", nullable = false)
    private boolean matchingOptOut;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "deactivated_at")
    private Instant deactivatedAt;

    protected User() {}

    public User(UUID id, String email, String normalizedEmail, String passwordHash, String platformRole) {
        Instant now = Instant.now();
        this.id = id;
        this.email = email;
        this.normalizedEmail = normalizedEmail;
        this.passwordHash = passwordHash;
        this.platformRole = platformRole;
        this.status = "ACTIVE";
        this.emailVerified = false;
        this.matchingOptOut = false;
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PostLoad
    @PostPersist
    void markNotNew() {
        this.isNew = false;
    }

    @Override
    public boolean isNew() {
        return isNew;
    }

    public UUID getId() { return id; }
    public String getEmail() { return email; }
    public String getNormalizedEmail() { return normalizedEmail; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
        this.updatedAt = Instant.now();
    }
    public String getPlatformRole() { return platformRole; }
    public void setPlatformRole(String platformRole) {
        this.platformRole = platformRole;
        this.updatedAt = Instant.now();
    }
    public String getStatus() { return status; }
    public void setStatus(String status) {
        this.status = status;
        this.updatedAt = Instant.now();
        if ("DEACTIVATED".equals(status)) {
            this.deactivatedAt = Instant.now();
        }
    }
    public boolean isEmailVerified() { return emailVerified; }
    public void setEmailVerified(boolean emailVerified) {
        this.emailVerified = emailVerified;
        this.updatedAt = Instant.now();
    }
    public String getEmailVerificationTokenHash() { return emailVerificationTokenHash; }
    public Instant getEmailVerificationExpiresAt() { return emailVerificationExpiresAt; }
    public void setVerificationToken(String tokenHash, Instant expiresAt) {
        this.emailVerificationTokenHash = tokenHash;
        this.emailVerificationExpiresAt = expiresAt;
        this.updatedAt = Instant.now();
    }
    public boolean isMatchingOptOut() { return matchingOptOut; }
    public void setMatchingOptOut(boolean matchingOptOut) {
        this.matchingOptOut = matchingOptOut;
        this.updatedAt = Instant.now();
    }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public Instant getDeactivatedAt() { return deactivatedAt; }
}
