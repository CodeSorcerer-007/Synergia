package com.synergia.platform.impact.repository;

import com.synergia.platform.impact.domain.ImpactMetric;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ImpactMetricRepository extends JpaRepository<ImpactMetric, UUID> {
    List<ImpactMetric> findBySolutionIdOrderByCreatedAtAsc(UUID solutionId);
    List<ImpactMetric> findBySolutionIdIn(Collection<UUID> solutionIds);
}
