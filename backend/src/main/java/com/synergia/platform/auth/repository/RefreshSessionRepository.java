package com.synergia.platform.auth.repository;

import com.synergia.platform.auth.domain.RefreshSession;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface RefreshSessionRepository extends JpaRepository<RefreshSession, UUID> {
    Optional<RefreshSession> findByTokenHash(String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT rs FROM RefreshSession rs WHERE rs.tokenHash = :tokenHash")
    Optional<RefreshSession> findByTokenHashForUpdate(String tokenHash);

    @Modifying
    @Query("UPDATE RefreshSession rs SET rs.revokedAt = CURRENT_TIMESTAMP WHERE rs.userId = :userId AND rs.revokedAt IS NULL")
    void revokeAllActiveForUser(UUID userId);

    @Modifying
    @Query("UPDATE RefreshSession rs SET rs.revokedAt = CURRENT_TIMESTAMP WHERE rs.familyId = :familyId AND rs.revokedAt IS NULL")
    void revokeFamily(UUID familyId);
}
