package com.synergia.platform.application.repository;

import com.synergia.platform.application.domain.ApplicationEvent;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApplicationEventRepository extends JpaRepository<ApplicationEvent, UUID> {
    List<ApplicationEvent> findByApplicationIdOrderByCreatedAtAsc(UUID applicationId);
    List<ApplicationEvent> findByApplicationIdInOrderByCreatedAtAsc(Collection<UUID> applicationIds);
}
