package com.synergia.platform.user.repository;

import com.synergia.platform.user.domain.UserProfile;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserProfileRepository extends JpaRepository<UserProfile, UUID> {
    Optional<UserProfile> findByUsername(String username);
    List<UserProfile> findByUsernameIn(Collection<String> usernames);
    boolean existsByUsername(String username);
    List<UserProfile> findByUserIdIn(Collection<UUID> userIds);
}
