package com.synergia.platform.task.repository;

import com.synergia.platform.task.domain.TaskHistory;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskHistoryRepository extends JpaRepository<TaskHistory, UUID> {
    List<TaskHistory> findByTaskIdOrderByCreatedAtDesc(UUID taskId);
}
