package com.synergia.platform.user.repository;

import com.synergia.platform.user.domain.UserInterest;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface UserInterestRepository extends JpaRepository<UserInterest, UserInterest.Key> {
    List<UserInterest> findByUserId(UUID userId);

    @Modifying
    @Query("DELETE FROM UserInterest ui WHERE ui.userId = :userId")
    void deleteByUserId(UUID userId);
}
