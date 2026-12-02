package com.synergia.platform.evaluation.repository;

import com.synergia.platform.evaluation.domain.EvaluatorAssignment;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EvaluatorAssignmentRepository extends JpaRepository<EvaluatorAssignment, UUID> {
    List<EvaluatorAssignment> findByChallengeId(UUID challengeId);
    List<EvaluatorAssignment> findByEvaluatorId(UUID evaluatorId);
    Optional<EvaluatorAssignment> findByChallengeIdAndWorkspaceIdAndEvaluatorId(UUID challengeId, UUID workspaceId, UUID evaluatorId);
    boolean existsByChallengeIdAndEvaluatorId(UUID challengeId, UUID evaluatorId);
}
