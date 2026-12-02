package com.synergia.platform.user.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_skills")
public class UserSkill {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "skill_id", nullable = false)
    private Skill skill;

    @Column(nullable = false, length = 32)
    private String proficiency;

    @Column(name = "years_experience")
    private Integer yearsExperience;

    @Column(name = "evidence_note", length = 500)
    private String evidenceNote;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected UserSkill() {}

    public UserSkill(UUID id, User user, Skill skill, String proficiency, Integer yearsExperience, String evidenceNote) {
        this.id = id;
        this.user = user;
        this.skill = skill;
        this.proficiency = proficiency;
        this.yearsExperience = yearsExperience;
        this.evidenceNote = evidenceNote;
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public User getUser() { return user; }
    public Skill getSkill() { return skill; }
    public String getProficiency() { return proficiency; }
    public Integer getYearsExperience() { return yearsExperience; }
    public String getEvidenceNote() { return evidenceNote; }
    public Instant getCreatedAt() { return createdAt; }
}
