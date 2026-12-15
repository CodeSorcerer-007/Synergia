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

    @EntityGraph(attributePaths = "category")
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
            SELECT c.* FROM challenges c
            JOIN challenge_categories cat ON cat.id = c.category_id
            LEFT JOIN organizations o ON o.id = c.organization_id
            WHERE c.visibility = 'PUBLIC'
              AND c.status = :status
              AND (:categorySlug = '' OR cat.slug = :categorySlug)
              AND (:skillSlug = '' OR EXISTS (
                  SELECT 1 FROM challenge_required_skills crs
                  JOIN skills s ON s.id = crs.skill_id
                  WHERE crs.challenge_id = c.id AND s.slug = :skillSlug
              ))
              AND (:difficulty = '' OR c.difficulty = :difficulty)
              AND (:participationMode = '' OR c.participation_mode = :participationMode)
              AND (:rewardMode = 'ALL'
                   OR (:rewardMode = 'WITH_REWARD' AND (c.reward_amount_minor IS NOT NULL OR c.reward_description IS NOT NULL))
                   OR (:rewardMode = 'NO_REWARD' AND c.reward_amount_minor IS NULL AND c.reward_description IS NULL))
              AND (:orgIdText = '' OR c.organization_id = CAST(NULLIF(:orgIdText, '') AS uuid))
              AND (:q = '' OR
                   to_tsvector('english', coalesce(c.title, '') || ' ' || coalesce(c.summary, '') || ' ' || coalesce(c.problem_statement, ''))
                   @@ plainto_tsquery('english', :q)
                   OR c.title ILIKE CONCAT('%', :q, '%')
                   OR c.summary ILIKE CONCAT('%', :q, '%')
                   OR coalesce(o.name, '') ILIKE CONCAT('%', :q, '%')
                   OR EXISTS (
                       SELECT 1 FROM challenge_tags ct
                       WHERE ct.challenge_id = c.id AND ct.tag ILIKE CONCAT('%', :q, '%')
                   ))
            ORDER BY
              CASE WHEN :sortBy = 'deadline' THEN c.due_at END ASC NULLS LAST,
              CASE WHEN :sortBy = 'popular' THEN c.popularity_score END DESC NULLS LAST,
              c.published_at DESC NULLS LAST,
              c.created_at DESC
            """,
        countQuery = """
            SELECT COUNT(c.id) FROM challenges c
            JOIN challenge_categories cat ON cat.id = c.category_id
            LEFT JOIN organizations o ON o.id = c.organization_id
            WHERE c.visibility = 'PUBLIC'
              AND c.status = :status
              AND (:categorySlug = '' OR cat.slug = :categorySlug)
              AND (:skillSlug = '' OR EXISTS (
                  SELECT 1 FROM challenge_required_skills crs
                  JOIN skills s ON s.id = crs.skill_id
                  WHERE crs.challenge_id = c.id AND s.slug = :skillSlug
              ))
              AND (:difficulty = '' OR c.difficulty = :difficulty)
              AND (:participationMode = '' OR c.participation_mode = :participationMode)
              AND (:rewardMode = 'ALL'
                   OR (:rewardMode = 'WITH_REWARD' AND (c.reward_amount_minor IS NOT NULL OR c.reward_description IS NOT NULL))
                   OR (:rewardMode = 'NO_REWARD' AND c.reward_amount_minor IS NULL AND c.reward_description IS NULL))
              AND (:orgIdText = '' OR c.organization_id = CAST(NULLIF(:orgIdText, '') AS uuid))
              AND (:q = '' OR
                   to_tsvector('english', coalesce(c.title, '') || ' ' || coalesce(c.summary, '') || ' ' || coalesce(c.problem_statement, ''))
                   @@ plainto_tsquery('english', :q)
                   OR c.title ILIKE CONCAT('%', :q, '%')
                   OR c.summary ILIKE CONCAT('%', :q, '%')
                   OR coalesce(o.name, '') ILIKE CONCAT('%', :q, '%')
                   OR EXISTS (
                       SELECT 1 FROM challenge_tags ct
                       WHERE ct.challenge_id = c.id AND ct.tag ILIKE CONCAT('%', :q, '%')
                   ))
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
        @Param("rewardMode") String rewardMode,
        @Param("orgIdText") String orgIdText,
        @Param("sortBy") String sortBy,
        Pageable pageable
    );
}
