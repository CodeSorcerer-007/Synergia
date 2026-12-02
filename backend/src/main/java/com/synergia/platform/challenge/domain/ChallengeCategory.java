package com.synergia.platform.challenge.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "challenge_categories")
public class ChallengeCategory {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true, length = 64)
    private String slug;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 300)
    private String description;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    protected ChallengeCategory() {}

    public ChallengeCategory(UUID id, String slug, String name, String description, int displayOrder) {
        this.id = id;
        this.slug = slug;
        this.name = name;
        this.description = description;
        this.displayOrder = displayOrder;
    }

    public UUID getId() { return id; }
    public String getSlug() { return slug; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public int getDisplayOrder() { return displayOrder; }
}
