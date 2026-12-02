package com.synergia.platform.decision.repository;

import com.synergia.platform.decision.domain.DecisionRecord;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DecisionRecordRepository extends JpaRepository<DecisionRecord, UUID> {
    List<DecisionRecord> findByWorkspaceIdOrderByDecidedAtDesc(UUID workspaceId);
}
