package com.synergia.platform.challenge.repository;

import com.synergia.platform.challenge.domain.ChallengeRequiredSkill;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface ChallengeRequiredSkillRepository extends JpaRepository<ChallengeRequiredSkill, UUID> {
    @EntityGraph(attributePaths = "skill")
    List<ChallengeRequiredSkill> findByChallengeId(UUID challengeId);

    @EntityGraph(attributePaths = "skill")
    List<ChallengeRequiredSkill> findByChallengeIdIn(Collection<UUID> challengeIds);

    @Modifying
    @Query("DELETE FROM ChallengeRequiredSkill crs WHERE crs.challengeId = :challengeId")
    void deleteByChallengeId(UUID challengeId);
}
