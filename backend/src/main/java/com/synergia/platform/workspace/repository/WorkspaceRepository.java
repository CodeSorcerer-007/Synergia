package com.synergia.platform.workspace.repository;

import com.synergia.platform.workspace.domain.Workspace;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface WorkspaceRepository extends JpaRepository<Workspace, UUID> {
    Optional<Workspace> findByTeamId(UUID teamId);
    List<Workspace> findByChallengeIdOrderByCreatedAtDesc(UUID challengeId);
    List<Workspace> findByChallengeIdIn(Collection<UUID> challengeIds);
    List<Workspace> findByTeamIdIn(Collection<UUID> teamIds);

    @Query("""
        SELECT COUNT(w) FROM Workspace w
        JOIN Challenge c ON c.id = w.challengeId
        WHERE c.organizationId = :orgId AND w.status = 'ACTIVE'
        """)
    long countActiveForOrganization(UUID orgId);

    @Query("""
        SELECT w FROM Workspace w
        JOIN Challenge c ON c.id = w.challengeId
        WHERE c.organizationId = :orgId
        ORDER BY w.createdAt DESC
        """)
    List<Workspace> findAllForOrganization(UUID orgId);
}
