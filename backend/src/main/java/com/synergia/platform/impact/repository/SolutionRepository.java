package com.synergia.platform.impact.repository;

import com.synergia.platform.impact.domain.Solution;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SolutionRepository extends JpaRepository<Solution, UUID> {
    Optional<Solution> findByWorkspaceId(UUID workspaceId);
    Optional<Solution> findBySlug(String slug);
    Page<Solution> findByVisibilityOrderByPublishedAtDesc(String visibility, Pageable pageable);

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
