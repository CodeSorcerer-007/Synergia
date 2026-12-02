package com.synergia.platform.challenge.repository;

import com.synergia.platform.challenge.domain.ChallengeCategory;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChallengeCategoryRepository extends JpaRepository<ChallengeCategory, UUID> {
    Optional<ChallengeCategory> findBySlug(String slug);
    List<ChallengeCategory> findAllByOrderByDisplayOrderAscNameAsc();
}
