package com.synergia.platform.discussion.repository;

import com.synergia.platform.discussion.domain.TaskComment;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskCommentRepository extends JpaRepository<TaskComment, UUID> {
    List<TaskComment> findByWorkspaceIdAndTaskIdIsNullOrderByCreatedAtAsc(UUID workspaceId);
    List<TaskComment> findByTaskIdOrderByCreatedAtAsc(UUID taskId);
}
