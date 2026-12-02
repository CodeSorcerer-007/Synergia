package com.synergia.platform.submission.repository;

import com.synergia.platform.submission.domain.Submission;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SubmissionRepository extends JpaRepository<Submission, UUID> {
    List<Submission> findByWorkspaceIdOrderByVersionNumberDesc(UUID workspaceId);
    List<Submission> findByChallengeIdOrderBySubmittedAtDesc(UUID challengeId);
    Optional<Submission> findTopByWorkspaceIdOrderByVersionNumberDesc(UUID workspaceId);

    @Query("""
        SELECT COUNT(s) FROM Submission s
        JOIN Challenge c ON c.id = s.challengeId
        WHERE c.organizationId = :orgId
          AND s.status IN ('SUBMITTED', 'RESUBMITTED', 'UNDER_EVALUATION')
        """)
    long countAwaitingEvaluationForOrganization(UUID orgId);
}
