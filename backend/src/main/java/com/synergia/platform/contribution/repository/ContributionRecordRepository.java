package com.synergia.platform.contribution.repository;

import com.synergia.platform.contribution.domain.ContributionRecord;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContributionRecordRepository extends JpaRepository<ContributionRecord, UUID> {
    List<ContributionRecord> findByUserIdOrderByCreatedAtDesc(UUID userId);
    List<ContributionRecord> findByWorkspaceIdOrderByCreatedAtDesc(UUID workspaceId);
}
