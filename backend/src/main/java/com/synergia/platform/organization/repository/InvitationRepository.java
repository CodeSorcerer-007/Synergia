package com.synergia.platform.organization.repository;

import com.synergia.platform.organization.domain.Invitation;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InvitationRepository extends JpaRepository<Invitation, UUID> {
    Optional<Invitation> findByTokenHash(String tokenHash);
    List<Invitation> findByResourceTypeAndResourceIdAndStatusOrderByCreatedAtDesc(String resourceType, UUID resourceId, String status);
    List<Invitation> findByInviteeUserIdAndStatusOrderByCreatedAtDesc(UUID inviteeUserId, String status);
    List<Invitation> findByInviteeEmailIgnoreCaseAndStatusOrderByCreatedAtDesc(String email, String status);
    boolean existsByResourceTypeAndResourceIdAndInviteeEmailIgnoreCaseAndStatus(
        String resourceType,
        UUID resourceId,
        String inviteeEmail,
        String status
    );
}
