package com.synergia.platform.organization.repository;

import com.synergia.platform.organization.domain.Organization;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrganizationRepository extends JpaRepository<Organization, UUID> {
    Optional<Organization> findBySlug(String slug);
    boolean existsBySlug(String slug);
    List<Organization> findByIdIn(Collection<UUID> ids);
    Page<Organization> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
