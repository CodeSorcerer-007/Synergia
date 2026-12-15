package com.synergia.platform.milestone.repository;

import com.synergia.platform.milestone.domain.Milestone;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MilestoneRepository extends JpaRepository<Milestone, UUID> {
    List<Milestone> findByWorkspaceIdOrderBySortOrderAscCreatedAtAsc(UUID workspaceId);
    List<Milestone> findByWorkspaceIdInOrderBySortOrderAscCreatedAtAsc(Collection<UUID> workspaceIds);
}
