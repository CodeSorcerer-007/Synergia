package com.synergia.platform;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.synergia.platform.challenge.api.ChallengeDtos.*;
import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.domain.ChallengeCategory;
import com.synergia.platform.challenge.repository.*;
import com.synergia.platform.challenge.service.ChallengeService;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.InvalidStateTransitionException;
import com.synergia.platform.common.exception.RateLimitExceededException;
import com.synergia.platform.common.security.RateLimiterService;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.security.TokenHashUtil;
import com.synergia.platform.common.validation.UrlValidator;
import com.synergia.platform.notification.domain.Notification;
import com.synergia.platform.notification.repository.NotificationRepository;
import com.synergia.platform.notification.service.NotificationService;
import com.synergia.platform.organization.repository.OrganizationRepository;
import com.synergia.platform.organization.service.OrganizationService;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.SkillRepository;
import com.synergia.platform.user.repository.UserProfileRepository;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

class DomainUnitTest {

    @Test
    void urlValidatorAcceptsHttpHttpsAndRejectsUnsafeSchemes() {
        assertEquals("https://example.org/demo", UrlValidator.requireSafeHttpUrl(" https://example.org/demo ", "Demo URL"));
        assertEquals("http://localhost:5173/test", UrlValidator.requireSafeHttpUrl("http://localhost:5173/test", "URL"));
        assertNull(UrlValidator.requireSafeHttpUrl("   ", "URL"));
        assertThrows(BadRequestException.class, () -> UrlValidator.requireSafeHttpUrl("javascript:alert(1)", "Demo URL"));
        assertThrows(BadRequestException.class, () -> UrlValidator.requireSafeHttpUrl("file:///etc/passwd", "Demo URL"));
        assertThrows(BadRequestException.class, () -> UrlValidator.requireSafeHttpUrl("not-a-url", "Demo URL"));
    }

    @Test
    void tokenHashUtilGeneratesDeterministicHashesAndFormattedRecoveryCodes() {
        String code = TokenHashUtil.generateRecoveryCode();
        assertTrue(code.matches("^[A-Z0-9]{5}-[A-Z0-9]{5}$"), "Code format: " + code);
        String h1 = TokenHashUtil.sha256Hex("sample-token");
        String h2 = TokenHashUtil.sha256Hex("sample-token");
        assertEquals(h1, h2);
        assertEquals(64, h1.length());
        assertNotEquals(h1, TokenHashUtil.sha256Hex("other-token"));
    }

    @Test
    void rateLimiterEnforcesWindowThresholdLocally() {
        RateLimiterService limiter = new RateLimiterService(mock());
        String key = UUID.randomUUID().toString();
        limiter.checkLimit("test-bucket", key, 2, Duration.ofMinutes(1));
        limiter.checkLimit("test-bucket", key, 2, Duration.ofMinutes(1));
        assertThrows(RateLimitExceededException.class, () ->
            limiter.checkLimit("test-bucket", key, 2, Duration.ofMinutes(1))
        );
    }

    @Test
    void challengeCreationRejectsRubricWeightsNotSummingTo100() {
        ChallengeRepository challengeRepo = mock();
        ChallengeCategoryRepository categoryRepo = mock();
        ChallengeTagRepository tagRepo = mock();
        ChallengeRequiredSkillRepository reqSkillRepo = mock();
        EvaluationCriterionRepository criterionRepo = mock();
        OrganizationRepository orgRepo = mock();
        OrganizationService orgService = mock();
        SkillRepository skillRepo = mock();
        UserProfileRepository profileRepo = mock();
        AuditService auditService = mock();

        ChallengeService service = new ChallengeService(
            challengeRepo, categoryRepo, tagRepo, reqSkillRepo, criterionRepo,
            orgRepo, mock(), orgService, skillRepo, profileRepo, mock(), auditService
        );

        UUID orgId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        when(categoryRepo.findBySlug("software-systems"))
            .thenReturn(Optional.of(new ChallengeCategory(UUID.randomUUID(), "software-systems", "Software", "Desc", 1)));

        CreateChallengeRequest invalidRubricReq = new CreateChallengeRequest(
            orgId,
            "software-systems",
            "Offline Sync Challenge",
            "Summary of enough characters.",
            "Long enough problem statement with real details and constraints.",
            null,
            "Working verified prototype.",
            null,
            "Repository and test suite",
            null,
            "INTERMEDIATE",
            "TEAM",
            "PUBLIC",
            false,
            true,
            10,
            4,
            null, null, null, null,
            null, null, null, null,
            List.of("offline"),
            List.of(new RequiredSkillInput("java", "REQUIRED")),
            List.of(new EvaluationCriterionInput("Fit", "Fits", 10, 80))
        );

        assertThrows(BadRequestException.class, () -> service.create(userId, invalidRubricReq));
    }

    @Test
    void challengeLifecycleRejectsIllegalStateTransitions() {
        ChallengeRepository challengeRepo = mock();
        ChallengeCategory cat = new ChallengeCategory(UUID.randomUUID(), "software-systems", "Software", "Desc", 1);
        UUID orgId = UUID.randomUUID();
        UUID challengeId = UUID.randomUUID();
        Challenge closed = new Challenge(
            challengeId, "closed-challenge", orgId, UUID.randomUUID(), cat,
            "Closed Challenge", "Summary text.", "Detailed problem statement here.", "Desired outcome", "Deliverables"
        );
        closed.setStatus("CLOSED");

        when(challengeRepo.findWithCategoryById(challengeId)).thenReturn(Optional.of(closed));
        ChallengeService service = new ChallengeService(
            challengeRepo, mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock()
        );
        SynergiaUserPrincipal admin = new SynergiaUserPrincipal(UUID.randomUUID(), "admin@synergia.local", "PLATFORM_ADMIN");

        assertThrows(InvalidStateTransitionException.class, () ->
            service.pause(challengeId, admin, new ChallengeStatusActionRequest("Pause", false))
        );
        assertThrows(InvalidStateTransitionException.class, () ->
            service.close(challengeId, admin, new ChallengeStatusActionRequest("Close", false))
        );
    }

    @Test
    void notificationServiceRoutesUnreadOnlyQueryCorrectly() {
        NotificationRepository repo = mock();
        UUID userId = UUID.randomUUID();
        Notification n = new Notification(
            UUID.randomUUID(), userId, "SYSTEM", "Unread item", "Body text", "/dashboard", Map.of()
        );
        when(repo.findByRecipientIdAndReadAtIsNullOrderByCreatedAtDesc(eq(userId), any(Pageable.class)))
            .thenReturn(new PageImpl<>(List.of(n)));
        when(repo.findByRecipientIdOrderByCreatedAtDesc(eq(userId), any(Pageable.class)))
            .thenReturn(new PageImpl<>(List.of(n)));
        when(repo.countByRecipientIdAndReadAtIsNull(userId)).thenReturn(1L);

        NotificationService service = new NotificationService(repo, mock(), mock(), mock(), mock());
        var unreadFeed = service.listForUser(userId, true, 0, 10);
        assertEquals(1, unreadFeed.unreadCount());
        assertEquals(1, unreadFeed.notifications().content().size());
        verify(repo).findByRecipientIdAndReadAtIsNullOrderByCreatedAtDesc(eq(userId), any(Pageable.class));

        service.listForUser(userId, false, 0, 10);
        verify(repo).findByRecipientIdOrderByCreatedAtDesc(eq(userId), any(Pageable.class));
    }

    @Test
    void challengeSearchPublicNormalizesNullFiltersAndUsesUnsortedPageRequestForNativeSort() {
        ChallengeRepository chRepo = mock();
        when(chRepo.searchPublic(
            anyString(), anyString(), anyString(), anyString(), anyString(),
            anyString(), anyString(), anyString(), anyString(), any(Pageable.class)
        )).thenReturn(new PageImpl<>(List.of()));

        ChallengeService service = new ChallengeService(
            chRepo, mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock()
        );

        service.searchPublic(null, "  ", null, null, null, true, "PUBLISHED", null, "popularity", 0, 12);

        verify(chRepo).searchPublic(
            "PUBLISHED", "", "", "", "", "", "WITH_REWARD", "", "popular", PageRequest.of(0, 12)
        );
        verify(chRepo).searchPublic(
            eq("PUBLISHED"), eq(""), eq(""), eq(""), eq(""), eq(""), eq("WITH_REWARD"), eq(""), eq("popular"),
            argThat(p -> p.getSort().equals(Sort.unsorted()))
        );
    }

    @Test
    void newProfilesDefaultToIndianTimezone() {
        User user = new User(UUID.randomUUID(), "ananya@example.in", "ananya@example.in", "hash", "USER");
        UserProfile profile = new UserProfile(user, "ananya-rao", "Ananya Rao");
        assertEquals("Asia/Kolkata", profile.getTimezone());
    }
}
