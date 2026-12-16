package com.synergia.platform.common.config;

import java.util.List;
import java.util.Map;

/**
 * Data-transfer records mapped directly from {@code classpath:seed/catalog-seed.json}.
 */
public final class CatalogSeedDefinitions {

    private CatalogSeedDefinitions() {}

    public record CatalogSeedBundle(
        Map<String, String> fieldContextsBySlug,
        List<UserSeedDef> users,
        List<OrganizationSeedDef> organizations,
        List<ChallengeSeedDef> challenges,
        List<SolutionSeedDef> solutions
    ) {}

    public record UserSeedDef(
        String key,
        boolean devOnly,
        String devEmail,
        String showcasePrefix,
        String role,
        String username,
        String displayName,
        String headline,
        String biography,
        String location,
        String timezone,
        String linkLabel,
        String linkUrl,
        String availability,
        int weeklyHours,
        String experienceLevel,
        List<String> preferredRoles,
        List<String> interests,
        List<SkillSeedDef> skills
    ) {}

    public record SkillSeedDef(
        String skillSlug,
        String proficiency,
        int years,
        String note
    ) {}

    public record OrganizationSeedDef(
        String key,
        String name,
        String slug,
        String description,
        String orgType,
        String website,
        String verificationStatus,
        String ownerKey,
        List<OrgMemberSeedDef> extraMembers
    ) {}

    public record OrgMemberSeedDef(String userKey, String role) {}

    public record ChallengeSeedDef(
        String key,
        String orgKey,
        String creatorKey,
        String categorySlug,
        String slug,
        String title,
        String summary,
        String problemStatement,
        String desiredOutcome,
        String constraints,
        String deliverables,
        String eligibility,
        String difficulty,
        String participationMode,
        String status,
        boolean blindEval,
        int maxTeamSize,
        String rewardDescription,
        String rewardCurrency,
        Long rewardAmountMinor,
        Integer opensOffsetHours,
        Integer closesOffsetHours,
        Integer dueOffsetHours,
        List<String> tags,
        List<String> requiredSkillSlugs,
        int popularity
    ) {}

    public record SolutionSeedDef(
        String challengeKey,
        String teamName,
        String leadKey,
        String contributorKey,
        String publisherKey,
        String title,
        String outcomeSummary,
        String validationNotes,
        String lessonsLearned,
        String futureWork,
        String demoUrl,
        String verificationStatus,
        List<MetricSeedDef> metrics,
        Integer publishedOffsetHours
    ) {}

    public record MetricSeedDef(
        String name,
        String value,
        String unit,
        String baseline,
        String method,
        String evidenceUrl,
        String status
    ) {}
}
