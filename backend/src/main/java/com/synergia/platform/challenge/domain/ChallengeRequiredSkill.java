package com.synergia.platform.challenge.domain;

import com.synergia.platform.user.domain.Skill;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "challenge_required_skills")
public class ChallengeRequiredSkill {

    @Id
    private UUID id;

    @Column(name = "challenge_id", nullable = false)
    private UUID challengeId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "skill_id", nullable = false)
    private Skill skill;

    @Column(nullable = false, length = 24)
    private String importance = "REQUIRED";

    protected ChallengeRequiredSkill() {}

    public ChallengeRequiredSkill(UUID id, UUID challengeId, Skill skill, String importance) {
        this.id = id;
        this.challengeId = challengeId;
        this.skill = skill;
        this.importance = importance != null ? importance : "REQUIRED";
    }

    public UUID getId() { return id; }
    public UUID getChallengeId() { return challengeId; }
    public Skill getSkill() { return skill; }
    public String getImportance() { return importance; }
}
