package com.synergia.platform.auth.repository;

import com.synergia.platform.auth.domain.RecoveryCode;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface RecoveryCodeRepository extends JpaRepository<RecoveryCode, UUID> {
    List<RecoveryCode> findByUserIdAndUsedAtIsNull(UUID userId);

    long countByUserIdAndUsedAtIsNull(UUID userId);

    @Modifying
    @Query("UPDATE RecoveryCode rc SET rc.usedAt = CURRENT_TIMESTAMP WHERE rc.userId = :userId AND rc.usedAt IS NULL")
    void invalidateAllUnusedForUser(UUID userId);
}
