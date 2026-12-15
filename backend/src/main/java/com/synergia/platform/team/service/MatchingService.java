package com.synergia.platform.team.service;

import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.domain.ChallengeRequiredSkill;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.challenge.repository.ChallengeRequiredSkillRepository;
import com.synergia.platform.team.api.TeamDtos.BuilderRecommendationResponse;
import com.synergia.platform.team.api.TeamDtos.ChallengeRecommendationResponse;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.domain.UserSkill;
import com.synergia.platform.user.repository.UserInterestRepository;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
import com.synergia.platform.user.repository.UserSkillRepository;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MatchingService {

    private final ChallengeRepository challengeRepository;
    private final ChallengeRequiredSkillRepository requiredSkillRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final UserSkillRepository userSkillRepository;
    private final UserInterestRepository userInterestRepository;

    public MatchingService(
        ChallengeRepository challengeRepository,
        ChallengeRequiredSkillRepository requiredSkillRepository,
        UserRepository userRepository,
        UserProfileRepository profileRepository,
        UserSkillRepository userSkillRepository,
        UserInterestRepository userInterestRepository
    ) {
        this.challengeRepository = challengeRepository;
        this.requiredSkillRepository = requiredSkillRepository;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.userSkillRepository = userSkillRepository;
        this.userInterestRepository = userInterestRepository;
    }

    @Transactional(readOnly = true)
    public List<ChallengeRecommendationResponse> recommendChallengesForBuilder(UUID userId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null || user.isMatchingOptOut()) {
            return List.of();
        }
        UserProfile profile = profileRepository.findById(userId).orElse(null);
        Set<String> mySkills = userSkillRepository.findByUserId(userId).stream()
            .map(us -> us.getSkill().getSlug())
            .collect(Collectors.toSet());
        Set<String> myInterests = userInterestRepository.findByUserId(userId).stream()
            .map(i -> i.getInterest().toLowerCase(Locale.ROOT))
            .collect(Collectors.toSet());

        List<Challenge> published = challengeRepository.findByStatusOrderByCreatedAtAsc("PUBLISHED", PageRequest.of(0, 100)).getContent();
        if (published.isEmpty()) {
            return List.of();
        }
        Map<UUID, List<ChallengeRequiredSkill>> skillsByChallenge = requiredSkillRepository
            .findByChallengeIdIn(published.stream().map(c -> c.getId()).toList())
            .stream()
            .collect(Collectors.groupingBy(rs -> rs.getChallengeId()));

        List<ChallengeRecommendationResponse> scored = new ArrayList<>();
        for (Challenge c : published) {
            if (!"PUBLIC".equals(c.getVisibility())) {
                continue;
            }
            int score = 10;
            List<String> reasons = new ArrayList<>();

            List<ChallengeRequiredSkill> reqSkills = skillsByChallenge.getOrDefault(c.getId(), List.of());
            List<String> matchedNames = new ArrayList<>();
            int requiredWeight = 0;
            int earnedWeight = 0;
            for (ChallengeRequiredSkill rs : reqSkills) {
                int w = "REQUIRED".equals(rs.getImportance()) ? 2 : 1;
                requiredWeight += w;
                if (mySkills.contains(rs.getSkill().getSlug())) {
                    earnedWeight += w;
                    matchedNames.add(rs.getSkill().getName());
                }
            }
            if (requiredWeight > 0 && !matchedNames.isEmpty()) {
                score += (int) Math.round((earnedWeight * 60.0) / requiredWeight);
                reasons.add("Matches " + matchedNames.size() + " skill" + (matchedNames.size() > 1 ? "s" : "")
                    + " (" + String.join(", ", matchedNames) + ")");
            }

            String catNameLower = c.getCategory().getName().toLowerCase(Locale.ROOT);
            String catSlugLower = c.getCategory().getSlug().toLowerCase(Locale.ROOT);
            boolean interestHit = myInterests.stream()
                .anyMatch(i -> catNameLower.contains(i) || catSlugLower.contains(i) || i.contains(catSlugLower));
            if (interestHit) {
                score += 18;
                reasons.add("Aligns with your stated interest in " + c.getCategory().getName());
            }

            if (profile != null && "AVAILABLE".equals(profile.getAvailability())) {
                score += 12;
                reasons.add("Your current availability fits active delivery");
            } else if (profile != null && "LIMITED".equals(profile.getAvailability())) {
                score += 6;
            }

            if (reasons.isEmpty()) {
                reasons.add("Open public challenge accepting applications");
            }

            scored.add(new ChallengeRecommendationResponse(
                c.getId(),
                c.getSlug(),
                c.getTitle(),
                c.getSummary(),
                c.getCategory().getName(),
                c.getDifficulty(),
                c.getParticipationMode(),
                c.getDueAt(),
                Math.min(score, 100),
                reasons
            ));
        }

        scored.sort(Comparator.comparingInt((ChallengeRecommendationResponse r) -> r.matchScore()).reversed());
        return scored.stream().limit(6).toList();
    }

    @Transactional(readOnly = true)
    public List<BuilderRecommendationResponse> recommendBuildersForChallenge(UUID challengeId, UUID excludeUserId) {
        List<ChallengeRequiredSkill> reqSkills = requiredSkillRepository.findByChallengeId(challengeId);
        Set<String> targetSlugs = reqSkills.stream().map(rs -> rs.getSkill().getSlug()).collect(Collectors.toSet());

        List<User> activeUsers = userRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 120)).getContent().stream()
            .filter(u -> "ACTIVE".equals(u.getStatus()) && !u.isMatchingOptOut() && !u.getId().equals(excludeUserId))
            .toList();
        if (activeUsers.isEmpty()) {
            return List.of();
        }
        List<UUID> userIds = activeUsers.stream().map(u -> u.getId()).toList();
        Map<UUID, UserProfile> profiles = profileRepository.findByUserIdIn(userIds).stream()
            .filter(p -> !"PRIVATE".equals(p.getVisibility()))
            .collect(Collectors.toMap(
                p -> p.getUserId() != null ? p.getUserId() : p.getUser().getId(),
                Function.identity()
            ));
        Map<UUID, List<UserSkill>> skillsByUser = userSkillRepository.findByUserIdIn(userIds).stream()
            .collect(Collectors.groupingBy(us -> us.getUser().getId()));

        List<BuilderRecommendationResponse> results = new ArrayList<>();
        for (User u : activeUsers) {
            UserProfile p = profiles.get(u.getId());
            if (p == null) continue;
            List<UserSkill> uSkills = skillsByUser.getOrDefault(u.getId(), List.of());
            List<String> matched = uSkills.stream()
                .filter(us -> targetSlugs.contains(us.getSkill().getSlug()))
                .map(us -> us.getSkill().getName())
                .toList();

            int score = 15;
            List<String> reasons = new ArrayList<>();
            if (!targetSlugs.isEmpty() && !matched.isEmpty()) {
                score += (int) Math.round((matched.size() * 65.0) / targetSlugs.size());
                reasons.add("Matches " + matched.size() + " required skill(s): " + String.join(", ", matched));
            }
            if ("AVAILABLE".equals(p.getAvailability())) {
                score += 20;
                reasons.add("Currently available" + (p.getWeeklyHours() != null ? " (" + p.getWeeklyHours() + " hrs/wk)" : ""));
            } else if ("LIMITED".equals(p.getAvailability())) {
                score += 10;
                reasons.add("Limited availability");
            }
            if (reasons.isEmpty()) {
                reasons.add("Public SYNERGIA builder profile");
            }

            results.add(new BuilderRecommendationResponse(
                u.getId(),
                p.getUsername(),
                p.getDisplayName(),
                p.getHeadline(),
                p.isShowAvailability() ? p.getAvailability() : "HIDDEN",
                p.getPreferredRoles(),
                Math.min(score, 100),
                reasons
            ));
        }

        results.sort(Comparator.comparingInt((BuilderRecommendationResponse r) -> r.matchScore()).reversed());
        return results.stream().limit(8).toList();
    }
}
