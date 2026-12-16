package com.synergia.platform.organization.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "organizations")
public class Organization {

    @Id
    private UUID id;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(nullable = false, unique = true, length = 120)
    private String slug;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "org_type", nullable = false, length = 48)
    private String orgType;

    @Column(length = 512)
    private String website;

    @Column(name = "logo_url", length = 512)
    private String logoUrl;

    @Column(nullable = false, length = 32)
    private String visibility = "PUBLIC";

    @Column(name = "verification_status", nullable = false, length = 32)
    private String verificationStatus = "UNVERIFIED";

    @Column(nullable = false, length = 32)
    private String status = "ACTIVE";

    @Column(name = "is_showcase", nullable = false)
    private boolean showcase;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Organization() {}

    public Organization(
        UUID id,
        String name,
        String slug,
        String description,
        String orgType,
        String website,
        String logoUrl,
        String visibility,
        UUID createdBy
    ) {
        Instant now = Instant.now();
        this.id = id;
        this.name = name;
        this.slug = slug;
        this.description = description;
        this.orgType = orgType;
        this.website = website;
        this.logoUrl = logoUrl;
        this.visibility = visibility != null ? visibility : "PUBLIC";
        this.createdBy = createdBy;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; this.updatedAt = Instant.now(); }
    public String getSlug() { return slug; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; this.updatedAt = Instant.now(); }
    public String getOrgType() { return orgType; }
    public void setOrgType(String orgType) { this.orgType = orgType; this.updatedAt = Instant.now(); }
    public String getWebsite() { return website; }
    public void setWebsite(String website) { this.website = website; this.updatedAt = Instant.now(); }
    public String getLogoUrl() { return logoUrl; }
    public void setLogoUrl(String logoUrl) { this.logoUrl = logoUrl; this.updatedAt = Instant.now(); }
    public String getVisibility() { return visibility; }
    public void setVisibility(String visibility) { this.visibility = visibility; this.updatedAt = Instant.now(); }
    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String verificationStatus) {
        this.verificationStatus = verificationStatus;
        this.updatedAt = Instant.now();
    }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; this.updatedAt = Instant.now(); }
    public boolean isShowcase() { return showcase; }
    public void setShowcase(boolean showcase) { this.showcase = showcase; }
    public UUID getCreatedBy() { return createdBy; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
