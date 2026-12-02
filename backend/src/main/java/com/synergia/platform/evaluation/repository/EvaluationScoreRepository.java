package com.synergia.platform.evaluation.repository;

import com.synergia.platform.evaluation.domain.EvaluationScore;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EvaluationScoreRepository extends JpaRepository<EvaluationScore, UUID> {
    List<EvaluationScore> findByEvaluationIdIn(Collection<UUID> evaluationIds);
}
