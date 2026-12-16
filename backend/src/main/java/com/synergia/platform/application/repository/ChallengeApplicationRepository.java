package com.synergia.platform.application.repository;

import com.synergia.platform.application.domain.ChallengeApplication;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ChallengeApplicationRepository extends JpaRepository<ChallengeApplication, UUID> {

    List<ChallengeApplication> findByApplicantIdOrderByCreatedAtDesc(UUID applicantId);

    Page<ChallengeApplication> findByChallengeIdOrderByCreatedAtDesc(UUID challengeId, Pageable pageable);

    Optional<ChallengeApplication> findFirstByChallengeIdAndApplicantIdOrderByCreatedAtDesc(UUID challengeId, UUID applicantId);

    long countByChallengeIdAndStatus(UUID challengeId, String status);

    @Query("""
        SELECT COUNT(a) > 0 FROM ChallengeApplication a
        WHERE a.challengeId = :challengeId
          AND a.applicantId = :applicantId
          AND a.status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'ACCEPTED')
        """)
    boolean existsActiveApplication(UUID challengeId, UUID applicantId);

    @Query("""
        SELECT a.status, COUNT(a) FROM ChallengeApplication a
        JOIN Challenge c ON c.id = a.challengeId
        WHERE c.organizationId = :orgId
        GROUP BY a.status
        """)
    List<Object[]> countByStatusForOrganization(UUID orgId);

    @Query("""
        SELECT COUNT(a) FROM ChallengeApplication a
        JOIN Challenge c ON c.id = a.challengeId
        WHERE c.organizationId = :orgId
          AND a.status IN ('SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED')
        """)
    long countAwaitingReviewForOrganization(UUID orgId);
}
