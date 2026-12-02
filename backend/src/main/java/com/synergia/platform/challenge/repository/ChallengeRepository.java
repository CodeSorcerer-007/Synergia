package com.synergia.platform.challenge.repository;

import com.synergia.platform.challenge.domain.Challenge;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ChallengeRepository extends JpaRepository<Challenge, UUID> {

    @EntityGraph(attributePaths = "category")
    Optional<Challenge> findWithCategoryById(UUID id);

    @EntityGraph(attributePaths = "category")
    Optional<Challenge> findWithCategoryBySlug(String slug);

    boolean existsBySlug(String slug);

    List<Challenge> findByIdIn(Collection<UUID> ids);

    @EntityGraph(attributePaths = "category")
    List<Challenge> findByOrganizationIdOrderByCreatedAtDesc(UUID organizationId);

    @EntityGraph(attributePaths = "category")
    Page<Challenge> findByStatusOrderByCreatedAtAsc(String status, Pageable pageable);

    long countByOrganizationId(UUID organizationId);
    long countByOrganizationIdAndStatus(UUID organizationId, String status);
    long countByStatus(String status);

    @Query(
        value = """
            SELECT DISTINCT c.* FROM challenges c
            JOIN challenge_categories cat ON cat.id = c.category_id
            LEFT JOIN organizations o ON o.id = c.organization_id
            LEFT JOIN challenge_tags ct ON ct.challenge_id = c.id
            LEFT JOIN challenge_required_skills crs ON crs.challenge_id = c.id
            LEFT JOIN skills s ON s.id = crs.skill_id
            WHERE c.visibility = 'PUBLIC'
              AND c.status = :status
              AND (:categorySlug IS NULL OR cat.slug = :categorySlug)
              AND (:skillSlug IS NULL OR s.slug = :skillSlug)
              AND (:difficulty IS NULL OR c.difficulty = :difficulty)
              AND (:participationMode IS NULL OR c.participation_mode = :participationMode)
              AND (:hasReward IS NULL OR (:hasReward = true AND (c.reward_amount_minor IS NOT NULL OR c.reward_description IS NOT NULL))
                                      OR (:hasReward = false AND c.reward_amount_minor IS NULL AND c.reward_description IS NULL))
              AND (:orgId IS NULL OR c.organization_id = :orgId)
              AND (:q IS NULL OR :q = '' OR
                   to_tsvector('english', coalesce(c.title, '') || ' ' || coalesce(c.summary, '') || ' ' || coalesce(c.problem_statement, ''))
                   @@ plainto_tsquery('english', :q)
                   OR LOWER(c.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(c.summary) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(coalesce(o.name, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(coalesce(ct.tag, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            """,
        countQuery = """
            SELECT COUNT(DISTINCT c.id) FROM challenges c
            JOIN challenge_categories cat ON cat.id = c.category_id
            LEFT JOIN organizations o ON o.id = c.organization_id
            LEFT JOIN challenge_tags ct ON ct.challenge_id = c.id
            LEFT JOIN challenge_required_skills crs ON crs.challenge_id = c.id
            LEFT JOIN skills s ON s.id = crs.skill_id
            WHERE c.visibility = 'PUBLIC'
              AND c.status = :status
              AND (:categorySlug IS NULL OR cat.slug = :categorySlug)
              AND (:skillSlug IS NULL OR s.slug = :skillSlug)
              AND (:difficulty IS NULL OR c.difficulty = :difficulty)
              AND (:participationMode IS NULL OR c.participation_mode = :participationMode)
              AND (:hasReward IS NULL OR (:hasReward = true AND (c.reward_amount_minor IS NOT NULL OR c.reward_description IS NOT NULL))
                                      OR (:hasReward = false AND c.reward_amount_minor IS NULL AND c.reward_description IS NULL))
              AND (:orgId IS NULL OR c.organization_id = :orgId)
              AND (:q IS NULL OR :q = '' OR
                   to_tsvector('english', coalesce(c.title, '') || ' ' || coalesce(c.summary, '') || ' ' || coalesce(c.problem_statement, ''))
                   @@ plainto_tsquery('english', :q)
                   OR LOWER(c.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(c.summary) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(coalesce(o.name, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(coalesce(ct.tag, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            """,
        nativeQuery = true
    )
    Page<Challenge> searchPublic(
        @Param("status") String status,
        @Param("q") String q,
        @Param("categorySlug") String categorySlug,
        @Param("skillSlug") String skillSlug,
        @Param("difficulty") String difficulty,
        @Param("participationMode") String participationMode,
        @Param("hasReward") Boolean hasReward,
        @Param("orgId") UUID orgId,
        Pageable pageable
    );
}
