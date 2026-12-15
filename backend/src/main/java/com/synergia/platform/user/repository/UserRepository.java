package com.synergia.platform.user.repository;

import com.synergia.platform.user.domain.User;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByNormalizedEmail(String normalizedEmail);
    Optional<User> findByEmailVerificationTokenHash(String tokenHash);
    boolean existsByNormalizedEmail(String normalizedEmail);
    Page<User> findAllByOrderByCreatedAtDesc(Pageable pageable);
    long countByPlatformRoleAndStatus(String platformRole, String status);
}
