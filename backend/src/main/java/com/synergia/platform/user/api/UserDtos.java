package com.synergia.platform.user.api;

import com.synergia.platform.user.domain.UserProfile.PortfolioLink;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class UserDtos {

    private UserDtos() {}

    public record SkillEntryDto(
        UUID skillId,
        String slug,
        String name,
        String category,
        String proficiency,
        Integer yearsExperience,
        String evidenceNote
    ) {}

    public record UpdateSkillItem(
        @NotBlank String skillSlug,
        @Pattern(regexp = "BEGINNER|INTERMEDIATE|ADVANCED|EXPERT") String proficiency,
        @Min(0) @Max(60) Integer yearsExperience,
        @Size(max = 500) String evidenceNote
    ) {}

    public record PortfolioLinkInput(
        @NotBlank @Size(max = 60) String label,
        @NotBlank @Size(max = 512) String url
    ) {}

    public record UpdateProfileRequest(
        @Pattern(regexp = "^[a-z0-9][a-z0-9\\-]{2,48}$", message = "Username must be 3-49 lowercase letters, numbers, or hyphens.")
        String username,

        @Size(min = 2, max = 120)
        String displayName,

        @Size(max = 180)
        String headline,

        @Size(max = 4000)
        String biography,

        @Size(max = 512)
        String avatarUrl,

        @Pattern(regexp = "AVAILABLE|LIMITED|UNAVAILABLE")
        String availability,

        @Min(0) @Max(80)
        Integer weeklyHours,

        @Size(max = 64)
        String timezone,

        @Size(max = 120)
        String location,

        @Pattern(regexp = "ENTRY|INTERMEDIATE|SENIOR|PRINCIPAL")
        String experienceLevel,

        @Size(max = 8)
        List<@NotBlank @Size(max = 60) String> preferredRoles,

        @Size(max = 12)
        List<@NotBlank @Size(max = 80) String> interests,

        @Size(max = 16)
        @Valid
        List<UpdateSkillItem> skills,

        @Size(max = 8)
        @Valid
        List<PortfolioLinkInput> portfolioLinks,

        @Pattern(regexp = "PUBLIC|MEMBERS_ONLY|PRIVATE")
        String visibility,

        Boolean showAvailability,
        Boolean showLinks,
        Boolean matchingOptOut
    ) {}

    public record ProfileCompletionResponse(
        int completionPercent,
        List<CompletionStep> steps
    ) {
        public record CompletionStep(String key, String label, boolean completed) {}
    }

    public record MyProfileResponse(
        UUID userId,
        String email,
        boolean emailVerified,
        String platformRole,
        String status,
        boolean matchingOptOut,
        String username,
        String displayName,
        String headline,
        String biography,
        String avatarUrl,
        String availability,
        Integer weeklyHours,
        String timezone,
        String location,
        String experienceLevel,
        List<String> preferredRoles,
        List<String> interests,
        List<SkillEntryDto> skills,
        List<PortfolioLink> portfolioLinks,
        String visibility,
        boolean showAvailability,
        boolean showLinks,
        long remainingRecoveryCodes,
        ProfileCompletionResponse profileCompletion,
        Instant createdAt,
        Instant updatedAt
    ) {}

    public record PublicProfileResponse(
        UUID userId,
        String username,
        String displayName,
        String headline,
        String biography,
        String avatarUrl,
        String availability,
        Integer weeklyHours,
        String timezone,
        String location,
        String experienceLevel,
        List<String> preferredRoles,
        List<String> interests,
        List<SkillEntryDto> skills,
        List<PortfolioLink> portfolioLinks,
        String visibility,
        Instant memberSince
    ) {}

    public record PersonalDataExportResponse(
        Instant exportedAt,
        MyProfileResponse accountAndProfile,
        String retentionNotice
    ) {}
}
