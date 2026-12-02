package com.synergia.platform.task.repository;

import com.synergia.platform.task.domain.Task;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskRepository extends JpaRepository<Task, UUID> {
    List<Task> findByWorkspaceIdOrderByCreatedAtDesc(UUID workspaceId);
    List<Task> findByWorkspaceIdInOrderByDueAtAsc(Collection<UUID> workspaceIds);
    List<Task> findByMilestoneId(UUID milestoneId);
    List<Task> findByAssigneeIdAndStatusNotInOrderByDueAtAsc(UUID assigneeId, Collection<String> excludedStatuses);
}
