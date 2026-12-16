package com.synergia.platform.user.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.domain.Persistable;

@Entity
@Table(name = "user_profiles")
public class UserProfile implements Persistable<UUID> {

    public record PortfolioLink(String label, String url) {}

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Transient
    private boolean isNew = true;

    @OneToOne(fetch = FetchType.LAZY)
    @MapsId
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false, unique = true, length = 64)
    private String username;

    @Column(name = "display_name", nullable = false, length = 120)
    private String displayName;

    @Column(length = 180)
    private String headline;

    @Column(columnDefinition = "TEXT")
    private String biography;

    @Column(name = "avatar_url", length = 512)
    private String avatarUrl;

    @Column(nullable = false, length = 32)
    private String availability = "AVAILABLE";

    @Column(name = "weekly_hours")
    private Integer weeklyHours;

    @Column(nullable = false, length = 64)
    private String timezone = "Asia/Kolkata";

    @Column(length = 120)
    private String location;

    @Column(name = "experience_level", nullable = false, length = 32)
    private String experienceLevel = "INTERMEDIATE";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "preferred_roles", columnDefinition = "jsonb", nullable = false)
    private List<String> preferredRoles = List.of();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "portfolio_links", columnDefinition = "jsonb", nullable = false)
    private List<PortfolioLink> portfolioLinks = List.of();

    @Column(nullable = false, length = 32)
    private String visibility = "PUBLIC";

    @Column(name = "show_availability", nullable = false)
    private boolean showAvailability = true;

    @Column(name = "show_links", nullable = false)
    private boolean showLinks = true;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected UserProfile() {}

    public UserProfile(User user, String username, String displayName) {
        this.user = user;
        this.username = username;
        this.displayName = displayName;
        this.updatedAt = Instant.now();
    }

    @PostLoad
    @PostPersist
    void markNotNew() {
        this.isNew = false;
    }

    @Override
    public UUID getId() {
        return userId;
    }

    @Override
    public boolean isNew() {
        return isNew || userId == null;
    }

    public UUID getUserId() { return userId; }
    public User getUser() { return user; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; this.updatedAt = Instant.now(); }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; this.updatedAt = Instant.now(); }
    public String getHeadline() { return headline; }
    public void setHeadline(String headline) { this.headline = headline; this.updatedAt = Instant.now(); }
    public String getBiography() { return biography; }
    public void setBiography(String biography) { this.biography = biography; this.updatedAt = Instant.now(); }
    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; this.updatedAt = Instant.now(); }
    public String getAvailability() { return availability; }
    public void setAvailability(String availability) { this.availability = availability; this.updatedAt = Instant.now(); }
    public Integer getWeeklyHours() { return weeklyHours; }
    public void setWeeklyHours(Integer weeklyHours) { this.weeklyHours = weeklyHours; this.updatedAt = Instant.now(); }
    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; this.updatedAt = Instant.now(); }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; this.updatedAt = Instant.now(); }
    public String getExperienceLevel() { return experienceLevel; }
    public void setExperienceLevel(String experienceLevel) { this.experienceLevel = experienceLevel; this.updatedAt = Instant.now(); }
    public List<String> getPreferredRoles() { return preferredRoles; }
    public void setPreferredRoles(List<String> preferredRoles) {
        this.preferredRoles = preferredRoles != null ? preferredRoles : List.of();
        this.updatedAt = Instant.now();
    }
    public List<PortfolioLink> getPortfolioLinks() { return portfolioLinks; }
    public void setPortfolioLinks(List<PortfolioLink> portfolioLinks) {
        this.portfolioLinks = portfolioLinks != null ? portfolioLinks : List.of();
        this.updatedAt = Instant.now();
    }
    public String getVisibility() { return visibility; }
    public void setVisibility(String visibility) { this.visibility = visibility; this.updatedAt = Instant.now(); }
    public boolean isShowAvailability() { return showAvailability; }
    public void setShowAvailability(boolean showAvailability) { this.showAvailability = showAvailability; this.updatedAt = Instant.now(); }
    public boolean isShowLinks() { return showLinks; }
    public void setShowLinks(boolean showLinks) { this.showLinks = showLinks; this.updatedAt = Instant.now(); }
    public Instant getUpdatedAt() { return updatedAt; }
}
