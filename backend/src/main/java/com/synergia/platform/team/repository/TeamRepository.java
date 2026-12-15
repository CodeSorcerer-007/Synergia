package com.synergia.platform.team.repository;

import com.synergia.platform.team.domain.Team;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TeamRepository extends JpaRepository<Team, UUID> {
    List<Team> findByChallengeIdOrderByCreatedAtDesc(UUID challengeId);
    List<Team> findByChallengeIdIn(Collection<UUID> challengeIds);
    Optional<Team> findByInviteCode(String inviteCode);
    List<Team> findByIdIn(Collection<UUID> ids);
}
