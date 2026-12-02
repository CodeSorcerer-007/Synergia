package com.synergia.platform.challenge.repository;

import com.synergia.platform.challenge.domain.ChallengeTag;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface ChallengeTagRepository extends JpaRepository<ChallengeTag, ChallengeTag.Key> {
    List<ChallengeTag> findByChallengeId(UUID challengeId);
    List<ChallengeTag> findByChallengeIdIn(Collection<UUID> challengeIds);

    @Modifying
    @Query("DELETE FROM ChallengeTag ct WHERE ct.challengeId = :challengeId")
    void deleteByChallengeId(UUID challengeId);
}
