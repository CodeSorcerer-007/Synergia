package com.synergia.platform.user.repository;

import com.synergia.platform.user.domain.UserSkill;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface UserSkillRepository extends JpaRepository<UserSkill, UUID> {
    @EntityGraph(attributePaths = "skill")
    List<UserSkill> findByUserId(UUID userId);

    @EntityGraph(attributePaths = "skill")
    List<UserSkill> findByUserIdIn(List<UUID> userIds);

    @Modifying
    @Query("DELETE FROM UserSkill us WHERE us.user.id = :userId")
    void deleteByUserId(UUID userId);
}
