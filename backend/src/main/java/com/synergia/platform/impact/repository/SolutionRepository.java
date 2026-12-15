package com.synergia.platform.impact.repository;

import com.synergia.platform.impact.domain.Solution;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SolutionRepository extends JpaRepository<Solution, UUID> {
    Optional<Solution> findByWorkspaceId(UUID workspaceId);
    Optional<Solution> findBySlug(String slug);
    Page<Solution> findByVisibilityOrderByPublishedAtDesc(String visibility, Pageable pageable);

    @Query(
        value = """
            SELECT s.* FROM solutions s
            LEFT JOIN challenges c ON c.id = s.challenge_id
            WHERE s.visibility = 'PUBLIC'
              AND (:verificationStatus = '' OR s.verification_status = :verificationStatus)
              AND (:q = '' OR
                   to_tsvector('english', coalesce(s.title, '') || ' ' || coalesce(s.outcome_summary, ''))
                   @@ plainto_tsquery('english', :q)
                   OR s.title ILIKE CONCAT('%', :q, '%')
                   OR s.outcome_summary ILIKE CONCAT('%', :q, '%')
                   OR COALESCE(c.title, '') ILIKE CONCAT('%', :q, '%'))
            ORDER BY s.published_at DESC
            """,
        countQuery = """
            SELECT COUNT(s.id) FROM solutions s
            LEFT JOIN challenges c ON c.id = s.challenge_id
            WHERE s.visibility = 'PUBLIC'
              AND (:verificationStatus = '' OR s.verification_status = :verificationStatus)
              AND (:q = '' OR
                   to_tsvector('english', coalesce(s.title, '') || ' ' || coalesce(s.outcome_summary, ''))
                   @@ plainto_tsquery('english', :q)
                   OR s.title ILIKE CONCAT('%', :q, '%')
                   OR s.outcome_summary ILIKE CONCAT('%', :q, '%')
                   OR COALESCE(c.title, '') ILIKE CONCAT('%', :q, '%'))
            """,
        nativeQuery = true
    )
    Page<Solution> searchPublic(
        @Param("q") String q,
        @Param("verificationStatus") String verificationStatus,
        Pageable pageable
    );

    @Query("""
        SELECT s FROM Solution s
        JOIN Challenge c ON c.id = s.challengeId
        WHERE c.organizationId = :orgId AND s.visibility = 'PUBLIC'
        ORDER BY s.publishedAt DESC
        """)
    List<Solution> findPublicByOrganizationId(UUID orgId);

    @Query("""
        SELECT COUNT(s) FROM Solution s
        JOIN Challenge c ON c.id = s.challengeId
        WHERE c.organizationId = :orgId
        """)
    long countForOrganization(UUID orgId);
}
