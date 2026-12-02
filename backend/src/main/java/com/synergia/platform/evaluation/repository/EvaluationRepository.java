package com.synergia.platform.evaluation.repository;

import com.synergia.platform.evaluation.domain.Evaluation;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EvaluationRepository extends JpaRepository<Evaluation, UUID> {
    List<Evaluation> findBySubmissionIdOrderByCreatedAtDesc(UUID submissionId);
    List<Evaluation> findBySubmissionIdIn(Collection<UUID> submissionIds);
    Optional<Evaluation> findBySubmissionIdAndEvaluatorId(UUID submissionId, UUID evaluatorId);
}
