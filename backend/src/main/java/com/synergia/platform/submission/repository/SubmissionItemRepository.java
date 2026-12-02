package com.synergia.platform.submission.repository;

import com.synergia.platform.submission.domain.SubmissionItem;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SubmissionItemRepository extends JpaRepository<SubmissionItem, UUID> {
    List<SubmissionItem> findBySubmissionIdIn(Collection<UUID> submissionIds);
    List<SubmissionItem> findBySubmissionId(UUID submissionId);
}
