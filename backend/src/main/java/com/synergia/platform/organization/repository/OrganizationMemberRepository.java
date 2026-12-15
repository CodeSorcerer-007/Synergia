package com.synergia.platform.organization.repository;

import com.synergia.platform.organization.domain.OrganizationMember;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrganizationMemberRepository extends JpaRepository<OrganizationMember, UUID> {
    Optional<OrganizationMember> findByOrganizationIdAndUserIdAndStatus(UUID organizationId, UUID userId, String status);
    List<OrganizationMember> findByOrganizationIdAndStatusOrderByJoinedAtAsc(UUID organizationId, String status);
    List<OrganizationMember> findByOrganizationIdInAndStatus(Collection<UUID> organizationIds, String status);
    List<OrganizationMember> findByUserIdAndStatusOrderByJoinedAtDesc(UUID userId, String status);
    long countByOrganizationIdAndRoleAndStatus(UUID organizationId, String role, String status);
    long countByOrganizationIdAndStatus(UUID organizationId, String status);
}
