package com.synergia.platform.team.repository;

import com.synergia.platform.team.domain.TeamMember;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TeamMemberRepository extends JpaRepository<TeamMember, UUID> {
    Optional<TeamMember> findByTeamIdAndUserIdAndStatus(UUID teamId, UUID userId, String status);
    List<TeamMember> findByTeamIdAndStatusOrderByJoinedAtAsc(UUID teamId, String status);
    List<TeamMember> findByTeamIdOrderByJoinedAtAsc(UUID teamId);
    List<TeamMember> findByTeamIdInOrderByJoinedAtAsc(Collection<UUID> teamIds);
    List<TeamMember> findByUserIdAndStatusOrderByJoinedAtDesc(UUID userId, String status);
    List<TeamMember> findByTeamIdInAndStatus(Collection<UUID> teamIds, String status);
    long countByTeamIdAndStatus(UUID teamId, String status);
}
