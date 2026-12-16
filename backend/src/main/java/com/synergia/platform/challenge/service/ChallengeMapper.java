package com.synergia.platform.challenge.service;

import com.synergia.platform.application.repository.ChallengeApplicationRepository;
import com.synergia.platform.challenge.api.ChallengeDtos.*;
import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.domain.ChallengeCategory;
import com.synergia.platform.challenge.repository.ChallengeCategoryRepository;
import com.synergia.platform.challenge.repository.ChallengeRequiredSkillRepository;
import com.synergia.platform.challenge.repository.ChallengeTagRepository;
import com.synergia.platform.challenge.repository.EvaluationCriterionRepository;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.organization.domain.Organization;
import com.synergia.platform.organization.repository.OrganizationMemberRepository;
import com.synergia.platform.organization.repository.OrganizationRepository;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

/**
 * Batch-loaded DTO mapper for challenge cards and visibility-checked challenge details.
 */
@Component
public class ChallengeMapper {

    private final ChallengeCategoryRepository categoryRepository;
    private final ChallengeTagRepository tagRepository;
    private final ChallengeRequiredSkillRepository requiredSkillRepository;
    private final EvaluationCriterionRepository criterionRepository;
    private final OrganizationRepository organizationRepository;
    private final OrganizationMemberRepository organizationMemberRepository;
    private final UserProfileRepository profileRepository;
    private final ChallengeApplicationRepository applicationRepository;

    public ChallengeMapper(
        ChallengeCategoryRepository categoryRepository,
        ChallengeTagRepository tagRepository,
        ChallengeRequiredSkillRepository requiredSkillRepository,
        EvaluationCriterionRepository criterionRepository,
        OrganizationRepository organizationRepository,
        OrganizationMemberRepository organizationMemberRepository,
        UserProfileRepository profileRepository,
        ChallengeApplicationRepository applicationRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.tagRepository = tagRepository;
        this.requiredSkillRepository = requiredSkillRepository;
        this.criterionRepository = criterionRepository;
        this.organizationRepository = organizationRepository;
        this.organizationMemberRepository = organizationMemberRepository;
        this.profileRepository = profileRepository;
        this.applicationRepository = applicationRepository;
    }

    public ChallengeDetailResponse buildDetail(
        Challenge challenge,
        Optional<SynergiaUserPrincipal> viewer,
        boolean canManage
    ) {
        if (!"PUBLISHED".equals(challenge.getStatus()) && !"CLOSED".equals(challenge.getStatus()) && !canManage) {
            throw new ResourceNotFoundException("Challenge not found.");
        }
        if ("ORGANIZATION".equals(challenge.getVisibility())) {
            boolean orgMember = challenge.getOrganizationId() != null && viewer
                .flatMap(v -> organizationMemberRepository.findByOrganizationIdAndUserIdAndStatus(challenge.getOrganizationId(), v.userId(), "ACTIVE"))
                .isPresent();
            if (!orgMember && !canManage) {
                throw new ResourceNotFoundException("Challenge not found.");
            }
        }
        if ("INVITE_ONLY".equals(challenge.getVisibility()) && !canManage) {
            boolean hasApp = viewer
                .flatMap(v -> applicationRepository.findFirstByChallengeIdAndApplicantIdOrderByCreatedAtDesc(challenge.getId(), v.userId()))
                .isPresent();
            if (!hasApp) {
                throw new ResourceNotFoundException("Challenge not found.");
            }
        }

        Organization org = challenge.getOrganizationId() != null
            ? organizationRepository.findById(challenge.getOrganizationId()).orElse(null)
            : null;
        UserProfile creator = profileRepository.findById(challenge.getCreatedBy()).orElse(null);

        List<String> tags = tagRepository.findByChallengeId(challenge.getId()).stream()
            .map(tag -> tag.getTag()).sorted().toList();
        List<RequiredSkillDto> reqSkills = requiredSkillRepository.findByChallengeId(challenge.getId()).stream()
            .map(rs -> new RequiredSkillDto(rs.getSkill().getId(), rs.getSkill().getSlug(), rs.getSkill().getName(), rs.getSkill().getCategory(), rs.getImportance()))
            .toList();
        List<EvaluationCriterionDto> criteria = criterionRepository.findByChallengeIdOrderBySortOrderAsc(challenge.getId()).stream()
            .map(ec -> new EvaluationCriterionDto(ec.getId(), ec.getName(), ec.getDescription(), ec.getMaxScore(), ec.getWeightPercent(), ec.getSortOrder()))
            .toList();

        String myAppStatus = viewer
            .flatMap(v -> applicationRepository.findFirstByChallengeIdAndApplicantIdOrderByCreatedAtDesc(challenge.getId(), v.userId()))
            .map(a -> a.getStatus())
            .orElse(null);

        return new ChallengeDetailResponse(
            challenge.getId(),
            challenge.getSlug(),
            challenge.getTitle(),
            challenge.getSummary(),
            challenge.getProblemStatement(),
            challenge.getBackgroundContext(),
            challenge.getDesiredOutcome(),
            challenge.getConstraintsText(),
            challenge.getExpectedDeliverables(),
            challenge.getEligibilityRequirements(),
            challenge.getCategory().getSlug(),
            challenge.getCategory().getName(),
            challenge.getDifficulty(),
            challenge.getParticipationMode(),
            challenge.getVisibility(),
            challenge.getStatus(),
            canManage ? challenge.getModerationNote() : null,
            challenge.isBlindEvaluation(),
            challenge.isAllowResubmission(),
            challenge.getMaxParticipants(),
            challenge.getMaxTeamSize(),
            challenge.getRewardDescription(),
            challenge.getRewardCurrency(),
            challenge.getRewardAmountMinor(),
            challenge.getRewardTerms(),
            challenge.getApplicationOpensAt(),
            challenge.getApplicationClosesAt(),
            challenge.getStartsAt(),
            challenge.getDueAt(),
            challenge.getPublishedAt(),
            challenge.getClosedAt(),
            challenge.getPopularityScore(),
            challenge.isShowcase(),
            challenge.getVersion(),
            new PublisherSummary(
                org != null ? org.getId() : null,
                org != null ? org.getName() : null,
                org != null ? org.getSlug() : null,
                org != null ? org.getVerificationStatus() : null,
                org != null && org.isShowcase(),
                challenge.getCreatedBy(),
                creator != null ? creator.getDisplayName() : "Challenge Publisher"
            ),
            tags,
            reqSkills,
            criteria,
            canManage,
            myAppStatus
        );
    }

    public Page<ChallengeCardResponse> mapChallengesToCards(Page<Challenge> page) {
        List<ChallengeCardResponse> cards = mapChallengeListToCards(page.getContent());
        Map<UUID, ChallengeCardResponse> map = cards.stream()
            .collect(Collectors.toMap(card -> card.id(), Function.identity()));
        return page.map(c -> map.get(c.getId()));
    }

    public List<ChallengeCardResponse> mapChallengeListToCards(List<Challenge> challenges) {
        if (challenges.isEmpty()) {
            return List.of();
        }
        List<UUID> ids = challenges.stream().map(c -> c.getId()).toList();
        List<UUID> orgIds = challenges.stream().map(c -> c.getOrganizationId()).filter(Objects::nonNull).distinct().toList();
        List<UUID> creatorIds = challenges.stream().map(c -> c.getCreatedBy()).distinct().toList();
        List<UUID> categoryIds = challenges.stream().map(c -> c.getCategory().getId()).distinct().toList();

        Map<UUID, Organization> orgMap = orgIds.isEmpty() ? Map.of() :
            organizationRepository.findByIdIn(orgIds).stream().collect(Collectors.toMap(o -> o.getId(), Function.identity()));
        Map<UUID, UserProfile> creatorMap = profileRepository.findByUserIdIn(creatorIds).stream()
            .collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));
        Map<UUID, ChallengeCategory> catMap = categoryRepository.findAllById(categoryIds).stream()
            .collect(Collectors.toMap(cat -> cat.getId(), Function.identity()));

        Map<UUID, List<String>> tagMap = tagRepository.findByChallengeIdIn(ids).stream()
            .collect(Collectors.groupingBy(t -> t.getChallengeId(), Collectors.mapping(t -> t.getTag(), Collectors.toList())));
        Map<UUID, List<RequiredSkillDto>> skillMap = requiredSkillRepository.findByChallengeIdIn(ids).stream()
            .collect(Collectors.groupingBy(
                rs -> rs.getChallengeId(),
                Collectors.mapping(
                    rs -> new RequiredSkillDto(rs.getSkill().getId(), rs.getSkill().getSlug(), rs.getSkill().getName(), rs.getSkill().getCategory(), rs.getImportance()),
                    Collectors.toList()
                )
            ));

        return challenges.stream().map(c -> {
            Organization org = c.getOrganizationId() != null ? orgMap.get(c.getOrganizationId()) : null;
            UserProfile creator = creatorMap.get(c.getCreatedBy());
            ChallengeCategory cat = catMap.getOrDefault(c.getCategory().getId(), c.getCategory());
            return new ChallengeCardResponse(
                c.getId(),
                c.getSlug(),
                c.getTitle(),
                c.getSummary(),
                cat.getSlug(),
                cat.getName(),
                c.getDifficulty(),
                c.getParticipationMode(),
                c.getVisibility(),
                c.getStatus(),
                c.getMaxTeamSize(),
                c.getRewardDescription(),
                c.getRewardCurrency(),
                c.getRewardAmountMinor(),
                c.getApplicationClosesAt(),
                c.getDueAt(),
                c.getPublishedAt(),
                c.getPopularityScore(),
                c.isShowcase(),
                new PublisherSummary(
                    org != null ? org.getId() : null,
                    org != null ? org.getName() : null,
                    org != null ? org.getSlug() : null,
                    org != null ? org.getVerificationStatus() : null,
                    org != null && org.isShowcase(),
                    c.getCreatedBy(),
                    creator != null ? creator.getDisplayName() : "Publisher"
                ),
                tagMap.getOrDefault(c.getId(), List.of()),
                skillMap.getOrDefault(c.getId(), List.of())
            );
        }).toList();
    }
}
