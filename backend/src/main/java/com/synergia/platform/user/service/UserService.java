package com.synergia.platform.user.service;

import com.synergia.platform.auth.repository.RecoveryCodeRepository;
import com.synergia.platform.auth.repository.RefreshSessionRepository;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ConflictException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.RealtimeSessionRegistry;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.security.UserAuthStateService;
import com.synergia.platform.common.validation.UrlValidator;
import com.synergia.platform.user.api.UserDtos.*;
import com.synergia.platform.user.api.UserDtos.ProfileCompletionResponse.CompletionStep;
import com.synergia.platform.user.domain.Skill;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserInterest;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.domain.UserProfile.PortfolioLink;
import com.synergia.platform.user.domain.UserSkill;
import com.synergia.platform.user.repository.SkillRepository;
import com.synergia.platform.user.repository.UserInterestRepository;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
import com.synergia.platform.user.repository.UserSkillRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final SkillRepository skillRepository;
    private final UserSkillRepository userSkillRepository;
    private final UserInterestRepository userInterestRepository;
    private final RecoveryCodeRepository recoveryCodeRepository;
    private final RefreshSessionRepository refreshSessionRepository;
    private final AuditService auditService;
    private final UserAuthStateService userAuthStateService;
    private final RealtimeSessionRegistry realtimeSessionRegistry;

    public UserService(
        UserRepository userRepository,
        UserProfileRepository profileRepository,
        SkillRepository skillRepository,
        UserSkillRepository userSkillRepository,
        UserInterestRepository userInterestRepository,
        RecoveryCodeRepository recoveryCodeRepository,
        RefreshSessionRepository refreshSessionRepository,
        AuditService auditService,
        UserAuthStateService userAuthStateService,
        RealtimeSessionRegistry realtimeSessionRegistry
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.skillRepository = skillRepository;
        this.userSkillRepository = userSkillRepository;
        this.userInterestRepository = userInterestRepository;
        this.recoveryCodeRepository = recoveryCodeRepository;
        this.refreshSessionRepository = refreshSessionRepository;
        this.auditService = auditService;
        this.userAuthStateService = userAuthStateService;
        this.realtimeSessionRegistry = realtimeSessionRegistry;
    }

    @Transactional(readOnly = true)
    public MyProfileResponse getMe(UUID userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        UserProfile profile = profileRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Profile not found."));
        List<SkillEntryDto> skills = loadSkillDtos(userId);
        List<String> interests = loadInterests(userId);
        long remainingCodes = recoveryCodeRepository.countByUserIdAndUsedAtIsNull(userId);
        ProfileCompletionResponse completion = computeCompletion(profile, skills, interests);
        return toMyProfileResponse(user, profile, skills, interests, remainingCodes, completion);
    }

    @Transactional
    public MyProfileResponse updateMe(UUID userId, UpdateProfileRequest req) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        UserProfile profile = profileRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Profile not found."));

        if (req.username() != null && !req.username().equals(profile.getUsername())) {
            if (profileRepository.existsByUsername(req.username())) {
                throw new ConflictException("USERNAME_TAKEN", "Username '" + req.username() + "' is already taken.");
            }
            profile.setUsername(req.username());
        }
        if (req.displayName() != null) {
            profile.setDisplayName(req.displayName().trim());
        }
        if (req.headline() != null) {
            profile.setHeadline(req.headline().trim());
        }
        if (req.biography() != null) {
            profile.setBiography(req.biography().trim());
        }
        if (req.avatarUrl() != null) {
            profile.setAvatarUrl(UrlValidator.requireSafeHttpUrl(req.avatarUrl(), "Avatar URL"));
        }
        if (req.availability() != null) {
            profile.setAvailability(req.availability());
        }
        if (req.weeklyHours() != null) {
            profile.setWeeklyHours(req.weeklyHours());
        }
        if (req.timezone() != null) {
            profile.setTimezone(req.timezone().trim());
        }
        if (req.location() != null) {
            profile.setLocation(req.location().trim());
        }
        if (req.experienceLevel() != null) {
            profile.setExperienceLevel(req.experienceLevel());
        }
        if (req.preferredRoles() != null) {
            profile.setPreferredRoles(req.preferredRoles().stream().map(r -> r.trim()).distinct().toList());
        }
        if (req.portfolioLinks() != null) {
            List<PortfolioLink> validated = req.portfolioLinks().stream()
                .map(l -> new PortfolioLink(l.label().trim(), UrlValidator.requireSafeHttpUrl(l.url(), "Portfolio link")))
                .toList();
            profile.setPortfolioLinks(validated);
        }
        if (req.visibility() != null) {
            profile.setVisibility(req.visibility());
        }
        if (req.showAvailability() != null) {
            profile.setShowAvailability(req.showAvailability());
        }
        if (req.showLinks() != null) {
            profile.setShowLinks(req.showLinks());
        }
        if (req.matchingOptOut() != null) {
            user.setMatchingOptOut(req.matchingOptOut());
            userRepository.save(user);
        }

        profileRepository.save(profile);

        if (req.interests() != null) {
            userInterestRepository.deleteByUserId(userId);
            List<String> distinctInterests = req.interests().stream()
                .map(i -> i.trim())
                .filter(s -> !s.isBlank())
                .distinct()
                .toList();
            userInterestRepository.saveAll(distinctInterests.stream()
                .map(i -> new UserInterest(userId, i))
                .toList());
        }

        if (req.skills() != null) {
            userSkillRepository.deleteByUserId(userId);
            if (!req.skills().isEmpty()) {
                List<String> slugs = req.skills().stream().map(item -> item.skillSlug()).distinct().toList();
                Map<String, Skill> skillMap = new LinkedHashMap<>();
                for (Skill s : skillRepository.findBySlugIn(slugs)) {
                    skillMap.put(s.getSlug(), s);
                }
                List<UserSkill> toSave = new ArrayList<>();
                for (UpdateSkillItem item : req.skills()) {
                    Skill skill = skillMap.get(item.skillSlug());
                    if (skill == null) {
                        throw new BadRequestException("UNKNOWN_SKILL", "Unknown skill: " + item.skillSlug());
                    }
                    toSave.add(new UserSkill(
                        UUID.randomUUID(),
                        user,
                        skill,
                        item.proficiency() != null ? item.proficiency() : "INTERMEDIATE",
                        item.yearsExperience(),
                        item.evidenceNote() != null ? item.evidenceNote().trim() : null
                    ));
                }
                userSkillRepository.saveAll(toSave);
            }
        }

        auditService.record("PROFILE_UPDATED", "USER", userId, Map.of("username", profile.getUsername()));
        return getMe(userId);
    }

    @Transactional(readOnly = true)
    public ProfileCompletionResponse getProfileCompletion(UUID userId) {
        UserProfile profile = profileRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Profile not found."));
        return computeCompletion(profile, loadSkillDtos(userId), loadInterests(userId));
    }

    @Transactional(readOnly = true)
    public PublicProfileResponse getPublicProfile(String username, Optional<SynergiaUserPrincipal> viewer) {
        UserProfile profile = profileRepository.findByUsername(username)
            .orElseThrow(() -> new ResourceNotFoundException("Builder profile not found."));
        User owner = userRepository.findById(profile.getUserId())
            .orElseThrow(() -> new ResourceNotFoundException("Builder profile not found."));
        if (!"ACTIVE".equals(owner.getStatus())) {
            throw new ResourceNotFoundException("Builder profile not found.");
        }

        boolean isSelfOrAdmin = viewer.map(v -> v.userId().equals(owner.getId()) || v.isAdmin()).orElse(false);
        if ("PRIVATE".equals(profile.getVisibility()) && !isSelfOrAdmin) {
            throw new ResourceNotFoundException("Builder profile not found.");
        }
        if ("MEMBERS_ONLY".equals(profile.getVisibility()) && viewer.isEmpty()) {
            throw new ResourceNotFoundException("Builder profile is visible to signed-in SYNERGIA members only.");
        }

        return new PublicProfileResponse(
            owner.getId(),
            profile.getUsername(),
            profile.getDisplayName(),
            profile.getHeadline(),
            profile.getBiography(),
            profile.getAvatarUrl(),
            (profile.isShowAvailability() || isSelfOrAdmin) ? profile.getAvailability() : null,
            (profile.isShowAvailability() || isSelfOrAdmin) ? profile.getWeeklyHours() : null,
            profile.getTimezone(),
            profile.getLocation(),
            profile.getExperienceLevel(),
            profile.getPreferredRoles(),
            loadInterests(owner.getId()),
            loadSkillDtos(owner.getId()),
            (profile.isShowLinks() || isSelfOrAdmin) ? profile.getPortfolioLinks() : List.of(),
            profile.getVisibility(),
            owner.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public PersonalDataExportResponse exportPersonalData(UUID userId) {
        MyProfileResponse me = getMe(userId);
        auditService.record("USER_DATA_EXPORTED", "USER", userId, Map.of());
        return new PersonalDataExportResponse(
            Instant.now(),
            me,
            "Audit logs, active dispute records, and attributed submission/solution provenance are retained according to platform integrity policy."
        );
    }

    @Transactional
    public void deactivateAccount(UUID userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        user.setStatus("DEACTIVATED");
        userRepository.save(user);
        refreshSessionRepository.revokeAllActiveForUser(userId);
        if (userAuthStateService != null) {
            userAuthStateService.revokeAllAccessTokens(userId);
        }
        if (realtimeSessionRegistry != null) {
            realtimeSessionRegistry.disconnectUser(userId, "Account deactivated.");
        }
        auditService.record("USER_DEACTIVATED", "USER", userId, Map.of());
    }

    private List<SkillEntryDto> loadSkillDtos(UUID userId) {
        return userSkillRepository.findByUserId(userId).stream()
            .map(us -> new SkillEntryDto(
                us.getSkill().getId(),
                us.getSkill().getSlug(),
                us.getSkill().getName(),
                us.getSkill().getCategory(),
                us.getProficiency(),
                us.getYearsExperience(),
                us.getEvidenceNote()
            ))
            .toList();
    }

    private List<String> loadInterests(UUID userId) {
        return userInterestRepository.findByUserId(userId).stream()
            .map(ui -> ui.getInterest())
            .sorted()
            .toList();
    }

    private ProfileCompletionResponse computeCompletion(
        UserProfile profile,
        List<SkillEntryDto> skills,
        List<String> interests
    ) {
        List<CompletionStep> steps = List.of(
            new CompletionStep("headline", "Add a clear builder headline",
                profile.getHeadline() != null && !profile.getHeadline().isBlank()),
            new CompletionStep("biography", "Write a short biography describing how you solve problems",
                profile.getBiography() != null && profile.getBiography().trim().length() >= 20),
            new CompletionStep("skills", "List at least 2 verified or self-assessed skills",
                skills.size() >= 2),
            new CompletionStep("roles", "Select your preferred team role(s)",
                profile.getPreferredRoles() != null && !profile.getPreferredRoles().isEmpty()),
            new CompletionStep("interests", "Choose challenge areas of interest",
                !interests.isEmpty()),
            new CompletionStep("links", "Attach at least one portfolio, repository, or work sample link",
                profile.getPortfolioLinks() != null && !profile.getPortfolioLinks().isEmpty())
        );
        long done = steps.stream().filter(step -> step.completed()).count();
        int pct = (int) Math.round((done * 100.0) / steps.size());
        return new ProfileCompletionResponse(pct, steps);
    }

    private MyProfileResponse toMyProfileResponse(
        User user,
        UserProfile profile,
        List<SkillEntryDto> skills,
        List<String> interests,
        long remainingCodes,
        ProfileCompletionResponse completion
    ) {
        return new MyProfileResponse(
            user.getId(),
            user.getEmail(),
            user.isEmailVerified(),
            user.getPlatformRole(),
            user.getStatus(),
            user.isMatchingOptOut(),
            profile.getUsername(),
            profile.getDisplayName(),
            profile.getHeadline(),
            profile.getBiography(),
            profile.getAvatarUrl(),
            profile.getAvailability(),
            profile.getWeeklyHours(),
            profile.getTimezone(),
            profile.getLocation(),
            profile.getExperienceLevel(),
            profile.getPreferredRoles(),
            interests,
            skills,
            profile.getPortfolioLinks(),
            profile.getVisibility(),
            profile.isShowAvailability(),
            profile.isShowLinks(),
            remainingCodes,
            completion,
            user.getCreatedAt(),
            profile.getUpdatedAt()
        );
    }
}
