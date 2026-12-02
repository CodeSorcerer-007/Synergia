package com.synergia.platform.challenge.repository;

import com.synergia.platform.challenge.domain.EvaluationCriterion;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface EvaluationCriterionRepository extends JpaRepository<EvaluationCriterion, UUID> {
    List<EvaluationCriterion> findByChallengeIdOrderBySortOrderAsc(UUID challengeId);

    @Modifying
    @Query("DELETE FROM EvaluationCriterion ec WHERE ec.challengeId = :challengeId")
    void deleteByChallengeId(UUID challengeId);
}
