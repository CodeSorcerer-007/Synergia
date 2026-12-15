package com.synergia.platform;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.domain.ChallengeCategory;
import com.synergia.platform.challenge.domain.ChallengeRequiredSkill;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.challenge.repository.ChallengeRequiredSkillRepository;
import com.synergia.platform.team.api.TeamDtos.BuilderRecommendationResponse;
import com.synergia.platform.team.api.TeamDtos.ChallengeRecommendationResponse;
import com.synergia.platform.team.service.MatchingService;
import com.synergia.platform.user.domain.Skill;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.domain.UserSkill;
import com.synergia.platform.user.repository.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

class MatchingServiceTest {

    @Test
    void honorsOptOutAndRanksMatchingChallengesDeterministically() {
        ChallengeRepository chRepo = mock();
        ChallengeRequiredSkillRepository reqSkillRepo = mock();
        UserRepository userRepo = mock();
        UserProfileRepository profileRepo = mock();
        UserSkillRepository userSkillRepo = mock();
        UserInterestRepository interestRepo = mock();

        MatchingService matching = new MatchingService(chRepo, reqSkillRepo, userRepo, profileRepo, userSkillRepo, interestRepo);

        UUID optOutId = UUID.randomUUID();
        User optedOut = new User(optOutId, "opt@synergia.local", "opt@synergia.local", "h", "USER");
        optedOut.setMatchingOptOut(true);
        when(userRepo.findById(optOutId)).thenReturn(Optional.of(optedOut));
        assertTrue(matching.recommendChallengesForBuilder(optOutId).isEmpty());

        UUID builderId = UUID.randomUUID();
        User builder = new User(builderId, "b@synergia.local", "b@synergia.local", "h", "USER");
        UserProfile profile = new UserProfile(builder, "builder-one", "Builder One");
        profile.setAvailability("AVAILABLE");
        profile.setExperienceLevel("SENIOR");

        Skill javaSkill = new Skill(UUID.randomUUID(), "java", "Java", "Backend");
        Skill hardwareSkill = new Skill(UUID.randomUUID(), "pcb-design", "PCB Design", "Hardware");

        when(userRepo.findById(builderId)).thenReturn(Optional.of(builder));
        when(profileRepo.findById(builderId)).thenReturn(Optional.of(profile));
        when(userSkillRepo.findByUserId(builderId))
            .thenReturn(List.of(new UserSkill(UUID.randomUUID(), builder, javaSkill, "ADVANCED", 5, "Production APIs")));
        when(interestRepo.findByUserId(builderId)).thenReturn(List.of());

        ChallengeCategory cat = new ChallengeCategory(UUID.randomUUID(), "software-systems", "Software", "Desc", 1);
        UUID chJavaId = UUID.randomUUID();
        Challenge chJava = new Challenge(chJavaId, "java-api-challenge", UUID.randomUUID(), UUID.randomUUID(), cat,
            "Java Distributed API", "Summary", "Problem statement", "Outcome", "Deliverables");
        chJava.setStatus("PUBLISHED");
        chJava.setDifficulty("ADVANCED");

        UUID chHwId = UUID.randomUUID();
        Challenge chHw = new Challenge(chHwId, "pcb-challenge", UUID.randomUUID(), UUID.randomUUID(), cat,
            "Hardware PCB Layout", "Summary", "Problem statement", "Outcome", "Deliverables");
        chHw.setStatus("PUBLISHED");
        chHw.setDifficulty("BEGINNER");

        when(chRepo.findByStatusOrderByCreatedAtAsc(eq("PUBLISHED"), any(Pageable.class)))
            .thenReturn(new PageImpl<>(List.of(chHw, chJava)));
        when(reqSkillRepo.findByChallengeIdIn(anyList())).thenReturn(List.of(
            new ChallengeRequiredSkill(UUID.randomUUID(), chJavaId, javaSkill, "REQUIRED"),
            new ChallengeRequiredSkill(UUID.randomUUID(), chHwId, hardwareSkill, "REQUIRED")
        ));

        List<ChallengeRecommendationResponse> results = matching.recommendChallengesForBuilder(builderId);
        assertEquals(2, results.size());
        assertEquals("java-api-challenge", results.get(0).slug());
        assertTrue(results.get(0).matchScore() > results.get(1).matchScore());
        assertFalse(results.get(0).reasons().isEmpty());
    }

    @Test
    void recommendBuildersFiltersOptedOutPrivateAndExcludedAndHidesMaskedAvailability() {
        ChallengeRepository chRepo = mock();
        ChallengeRequiredSkillRepository reqSkillRepo = mock();
        UserRepository userRepo = mock();
        UserProfileRepository profileRepo = mock();
        UserSkillRepository userSkillRepo = mock();
        UserInterestRepository interestRepo = mock();

        MatchingService matching = new MatchingService(chRepo, reqSkillRepo, userRepo, profileRepo, userSkillRepo, interestRepo);

        UUID challengeId = UUID.randomUUID();
        UUID requesterId = UUID.randomUUID();
        UUID optOutId = UUID.randomUUID();
        UUID privateId = UUID.randomUUID();
        UUID matchedId = UUID.randomUUID();
        UUID maskedAvailableId = UUID.randomUUID();

        Skill javaSkill = new Skill(UUID.randomUUID(), "java", "Java", "Backend");
        when(reqSkillRepo.findByChallengeId(challengeId))
            .thenReturn(List.of(new ChallengeRequiredSkill(UUID.randomUUID(), challengeId, javaSkill, "REQUIRED")));

        User requester = new User(requesterId, "req@synergia.local", "req@synergia.local", "h", "USER");
        User optedOut = new User(optOutId, "opt@synergia.local", "opt@synergia.local", "h", "USER");
        optedOut.setMatchingOptOut(true);
        User privateUser = new User(privateId, "priv@synergia.local", "priv@synergia.local", "h", "USER");
        User matchedUser = new User(matchedId, "match@synergia.local", "match@synergia.local", "h", "USER");
        User maskedUser = new User(maskedAvailableId, "mask@synergia.local", "mask@synergia.local", "h", "USER");

        when(userRepo.findAllByOrderByCreatedAtDesc(any(Pageable.class)))
            .thenReturn(new PageImpl<>(List.of(requester, optedOut, privateUser, matchedUser, maskedUser)));

        UserProfile privProf = new UserProfile(privateUser, "priv-user", "Private Builder");
        privProf.setVisibility("PRIVATE");

        UserProfile matchedProf = new UserProfile(matchedUser, "java-pro", "Java Pro");
        matchedProf.setVisibility("PUBLIC");
        matchedProf.setAvailability("AVAILABLE");
        matchedProf.setShowAvailability(true);

        UserProfile maskedProf = new UserProfile(maskedUser, "hidden-avail", "Hidden Availability");
        maskedProf.setVisibility("PUBLIC");
        maskedProf.setAvailability("LIMITED");
        maskedProf.setShowAvailability(false);

        when(profileRepo.findByUserIdIn(anyList())).thenReturn(List.of(privProf, matchedProf, maskedProf));
        when(userSkillRepo.findByUserIdIn(anyList())).thenReturn(List.of(
            new UserSkill(UUID.randomUUID(), matchedUser, javaSkill, "EXPERT", 6, "Distributed systems")
        ));

        List<BuilderRecommendationResponse> recs = matching.recommendBuildersForChallenge(challengeId, requesterId);
        assertEquals(2, recs.size());
        assertEquals("java-pro", recs.get(0).username());
        assertEquals("AVAILABLE", recs.get(0).availability());
        assertTrue(recs.get(0).matchScore() > recs.get(1).matchScore());
        assertEquals("hidden-avail", recs.get(1).username());
        assertEquals("HIDDEN", recs.get(1).availability());
    }
}
