package com.synergia.platform.research.repository;

import com.synergia.platform.research.domain.ResearchItem;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResearchItemRepository extends JpaRepository<ResearchItem, UUID> {
    List<ResearchItem> findByWorkspaceIdOrderByCreatedAtDesc(UUID workspaceId);
}
