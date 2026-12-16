package com.synergia.platform;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

import com.synergia.platform.auth.api.AuthDtos.LoginRequest;
import com.synergia.platform.auth.domain.RefreshSession;
import com.synergia.platform.auth.repository.RecoveryCodeRepository;
import com.synergia.platform.auth.repository.RefreshSessionRepository;
import com.synergia.platform.auth.service.AuthService;
import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.domain.ChallengeCategory;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.config.AppProperties;
import com.synergia.platform.common.config.PlatformCatalogSeedSupport;
import com.synergia.platform.common.email.EmailDeliveryService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ConflictException;
import com.synergia.platform.common.exception.RateLimitExceededException;
import com.synergia.platform.common.exception.UnauthorizedException;
import com.synergia.platform.common.security.ClientIpResolver;
import com.synergia.platform.common.security.JwtService;
import com.synergia.platform.common.security.RateLimiterService;
import com.synergia.platform.common.security.RealtimeSessionRegistry;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.security.TokenHashUtil;
import com.synergia.platform.common.security.UserAuthStateService;
import com.synergia.platform.milestone.repository.MilestoneRepository;
import com.synergia.platform.notification.service.NotificationService;
import com.synergia.platform.task.domain.Task;
import com.synergia.platform.task.repository.TaskHistoryRepository;
import com.synergia.platform.task.repository.TaskRepository;
import com.synergia.platform.team.repository.TeamMemberRepository;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
import com.synergia.platform.workspace.api.WorkspaceDtos.CreateTaskRequest;
import com.synergia.platform.workspace.api.WorkspaceDtos.UpdateTaskRequest;
import com.synergia.platform.workspace.domain.Workspace;
import com.synergia.platform.workspace.service.WorkspaceAccessGuard;
import com.synergia.platform.workspace.service.WorkspaceAccessGuard.WorkspaceAccessContext;
import com.synergia.platform.workspace.service.WorkspaceEventPublisher;
import com.synergia.platform.workspace.service.WorkspacePlanningService;
import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;

class SecurityHardeningUnitTest {

    @Test
    void clientIpResolverRespectsTrustedHopsAndBlocksLeftSideSpoofing() {
        ClientIpResolver directResolver = new ClientIpResolver(0);
        MockHttpServletRequest spoofedDirect = new MockHttpServletRequest();
        spoofedDirect.setRemoteAddr("127.0.0.1");
        spoofedDirect.addHeader("X-Forwarded-For", "198.51.100.77");
        assertEquals("127.0.0.1", directResolver.resolve(spoofedDirect));

        // Vercel -> Render (Tomcat strips Render hop, leaving attacker spoof + real client IP)
        ClientIpResolver singleHopResolver = new ClientIpResolver(1);
        MockHttpServletRequest proxied = new MockHttpServletRequest();
        proxied.setRemoteAddr("76.76.21.21");
        proxied.addHeader("X-Forwarded-For", "1.1.1.1, 203.0.113.42");
        assertEquals("203.0.113.42", singleHopResolver.resolve(proxied));

        // Two-hop chain
        ClientIpResolver twoHopResolver = new ClientIpResolver(2);
        MockHttpServletRequest twoHops = new MockHttpServletRequest();
        twoHops.setRemoteAddr("10.0.0.5");
        twoHops.addHeader("X-Forwarded-For", "9.9.9.9, [2001:db8::9]:54321, 76.76.21.21");
        assertEquals("2001:db8::9", twoHopResolver.resolve(twoHops));

        // Malformed header safely falls back to remoteAddr
        MockHttpServletRequest malformed = new MockHttpServletRequest();
        malformed.setRemoteAddr("192.0.2.10:8080");
        malformed.addHeader("X-Forwarded-For", "not-an-ip; drop table users");
        assertEquals("192.0.2.10", singleHopResolver.resolve(malformed));
    }

    @Test
    void loginRunsConstantTimePasswordCheckForMissingAccountAndPreventsCrossIpEmailLockout() {
        UserRepository userRepo = mock();
        UserProfileRepository profileRepo = mock();
        RecoveryCodeRepository recoveryRepo = mock();
        RefreshSessionRepository refreshRepo = mock();
        PasswordEncoder passwordEncoder = mock();
        AuditService auditService = mock();
        EmailDeliveryService emailService = mock();
        ObjectProvider<StringRedisTemplate> noRedis = mock();
        when(noRedis.getIfAvailable()).thenReturn(null);

        AppProperties props = testProperties();
        JwtService jwtService = new JwtService(props);
        RateLimiterService rateLimiter = new RateLimiterService(noRedis);
        UserAuthStateService authStateService = new UserAuthStateService(userRepo, noRedis);
        RealtimeSessionRegistry sessionRegistry = new RealtimeSessionRegistry(null);

        when(passwordEncoder.encode(anyString())).thenReturn("{argon2}$dummy-hash");
        when(passwordEncoder.matches(anyString(), anyString())).thenReturn(false);

        AuthService authService = new AuthService(
            userRepo, profileRepo, recoveryRepo, refreshRepo, passwordEncoder, jwtService,
            rateLimiter, emailService, auditService, props, 10, 5L, null, null, authStateService, sessionRegistry
        );

        // Missing user still invokes passwordEncoder.matches for constant-time behavior
        when(userRepo.findByNormalizedEmail("ghost@synergia.test")).thenReturn(Optional.empty());
        assertThrows(UnauthorizedException.class, () ->
            authService.login(new LoginRequest("ghost@synergia.test", "WrongPassword1!"), "203.0.113.1", "Mozilla/5.0")
        );
        verify(passwordEncoder, times(1)).matches("WrongPassword1!", "{argon2}$dummy-hash");

        // Victim account exists
        UUID victimId = UUID.randomUUID();
        User victim = new User(victimId, "victim@synergia.test", "victim@synergia.test", "{argon2}$real-hash", "USER");
        UserProfile victimProfile = new UserProfile(victim, "victim-user", "Victim User");
        when(userRepo.findByNormalizedEmail("victim@synergia.test")).thenReturn(Optional.of(victim));
        when(profileRepo.findById(victimId)).thenReturn(Optional.of(victimProfile));
        when(passwordEncoder.matches("CorrectPass123!", "{argon2}$real-hash")).thenReturn(true);

        // Attacker IP sends 10 bad passwords for victim's email -> attacker IP gets rate-limited on 11th
        for (int i = 0; i < 10; i++) {
            assertThrows(UnauthorizedException.class, () ->
                authService.login(new LoginRequest("victim@synergia.test", "BadGuess123!"), "198.51.100.66", "AttackerBot")
            );
        }
        assertThrows(RateLimitExceededException.class, () ->
            authService.login(new LoginRequest("victim@synergia.test", "BadGuess123!"), "198.51.100.66", "AttackerBot")
        );

        // Victim logging in from their own IP is NOT locked out!
        var loginResult = authService.login(
            new LoginRequest("victim@synergia.test", "CorrectPass123!"), "203.0.113.99", "Chrome/130"
        );
        assertNotNull(loginResult.response().accessToken());
        assertEquals("victim@synergia.test", loginResult.response().user().email());
    }

    @Test
    void refreshGraceWindowDeduplicatesSameClientRetryButRevokesFamilyOnDifferentIp() {
        UserRepository userRepo = mock();
        UserProfileRepository profileRepo = mock();
        RecoveryCodeRepository recoveryRepo = mock();
        RefreshSessionRepository refreshRepo = mock();
        PasswordEncoder passwordEncoder = mock();
        AuditService auditService = mock();
        EmailDeliveryService emailService = mock();
        ObjectProvider<StringRedisTemplate> noRedis = mock();
        when(noRedis.getIfAvailable()).thenReturn(null);

        AppProperties props = testProperties();
        JwtService jwtService = new JwtService(props);
        RateLimiterService rateLimiter = new RateLimiterService(noRedis);
        UserAuthStateService authStateService = new UserAuthStateService(userRepo, noRedis);
        RealtimeSessionRegistry sessionRegistry = mock();

        AuthService authService = new AuthService(
            userRepo, profileRepo, recoveryRepo, refreshRepo, passwordEncoder, jwtService,
            rateLimiter, emailService, auditService, props, 10, 5L, null, null, authStateService, sessionRegistry
        );

        UUID userId = UUID.randomUUID();
        UUID familyId = UUID.randomUUID();
        String rawOldToken = "initial-refresh-token-value-1234567890";
        String oldHash = TokenHashUtil.sha256Hex(rawOldToken);

        User user = new User(userId, "tabs@synergia.test", "tabs@synergia.test", "hash", "USER");
        UserProfile profile = new UserProfile(user, "tabs-user", "Tabs User");
        RefreshSession session = new RefreshSession(
            UUID.randomUUID(), userId, familyId, oldHash,
            Instant.now().plusSeconds(3600), "Chrome/130", TokenHashUtil.sha256Hex("203.0.113.10")
        );

        when(refreshRepo.findByTokenHashForUpdate(oldHash)).thenReturn(Optional.of(session));
        when(userRepo.findById(userId)).thenReturn(Optional.of(user));
        when(profileRepo.findById(userId)).thenReturn(Optional.of(profile));

        // Tab 1 rotates refresh token normally
        var tab1Result = authService.refresh(rawOldToken, "203.0.113.10", "Chrome/130");
        assertTrue(session.isRevoked());
        assertNotNull(session.getReplacedById());

        // Tab 2 from SAME IP + SAME User-Agent retries within 5s grace window -> succeeds seamlessly without family revocation
        var tab2Result = authService.refresh(rawOldToken, "203.0.113.10", "Chrome/130");
        assertEquals(tab1Result.response().accessToken(), tab2Result.response().accessToken());
        verify(refreshRepo, never()).revokeFamily(any());

        // Stolen token replay from DIFFERENT IP -> immediately revokes family, bumps token version, and disconnects streams
        assertThrows(UnauthorizedException.class, () ->
            authService.refresh(rawOldToken, "198.51.100.200", "Chrome/130")
        );
        verify(refreshRepo).revokeFamily(familyId);
        assertFalse(authStateService.isTokenVersionValid(userId, 0L));
        verify(sessionRegistry).disconnectUser(eq(userId), contains("refresh reuse"));
    }

    @Test
    void userAuthStateServiceEvictsRoleChangesAndBumpsTokenVersion() {
        UserRepository userRepo = mock();
        ObjectProvider<StringRedisTemplate> noRedis = mock();
        when(noRedis.getIfAvailable()).thenReturn(null);

        UUID userId = UUID.randomUUID();
        User user = new User(userId, "role@synergia.test", "role@synergia.test", "hash", "PLATFORM_ADMIN");
        when(userRepo.findById(userId)).thenReturn(Optional.of(user));

        UserAuthStateService service = new UserAuthStateService(userRepo, noRedis);
        var state1 = service.findCurrentState(userId).orElseThrow();
        assertEquals("PLATFORM_ADMIN", state1.platformRole());
        assertTrue(service.isTokenVersionValid(userId, 0L));

        // Demote user and evict cache -> immediate visibility
        user.setPlatformRole("USER");
        service.evictUserState(userId);
        var state2 = service.findCurrentState(userId).orElseThrow();
        assertEquals("USER", state2.platformRole());

        // Revoke all access tokens -> old version 0 rejected, new version 1 accepted
        long nextVersion = service.revokeAllAccessTokens(userId);
        assertEquals(1L, nextVersion);
        assertFalse(service.isTokenVersionValid(userId, 0L));
        assertTrue(service.isTokenVersionValid(userId, 1L));
    }

    @Test
    void realtimeSessionRegistryDisconnectsRevokedWorkspaceAndUserStreams() throws IOException {
        NotificationService notificationService = mock();
        RealtimeSessionRegistry registry = new RealtimeSessionRegistry(notificationService);

        UUID userId = UUID.randomUUID();
        UUID wsA = UUID.randomUUID();
        UUID wsB = UUID.randomUUID();

        WebSocketSession sessionA = mock();
        when(sessionA.getId()).thenReturn("ws-sess-a");
        when(sessionA.isOpen()).thenReturn(true);

        WebSocketSession sessionB = mock();
        when(sessionB.getId()).thenReturn("ws-sess-b");
        when(sessionB.isOpen()).thenReturn(true);

        registry.registerTransportSession(sessionA);
        registry.bindUser("ws-sess-a", userId);
        registry.recordWorkspaceSubscription("ws-sess-a", "sub-1", wsA);

        registry.registerTransportSession(sessionB);
        registry.bindUser("ws-sess-b", userId);
        registry.recordWorkspaceSubscription("ws-sess-b", "sub-2", wsB);

        assertEquals(2, registry.activeSessionCount(userId));

        // Removing user from wsA closes ONLY sessionA
        int closedForWsA = registry.disconnectUserFromWorkspace(userId, wsA, "Removed from team.");
        assertEquals(1, closedForWsA);
        verify(sessionA).close(new CloseStatus(CloseStatus.POLICY_VIOLATION.getCode(), "Removed from team."));
        verify(sessionB).getId();
        verifyNoMoreInteractions(sessionB);
        assertEquals(1, registry.activeSessionCount(userId));

        // Disconnecting user closes remaining sessionB AND closes SSE emitters
        int closedAll = registry.disconnectUser(userId, "Account deactivated.");
        assertEquals(1, closedAll);
        verify(sessionB).close(new CloseStatus(CloseStatus.POLICY_VIOLATION.getCode(), "Account deactivated."));
        verify(notificationService).closeEmittersForUser(userId);
        assertEquals(0, registry.activeSessionCount(userId));
    }

    @Test
    void workspacePlanningServiceEnforcesTeamMembershipAndOptimisticLocking() {
        WorkspaceAccessGuard guard = mock();
        TeamMemberRepository teamMemberRepo = mock();
        MilestoneRepository milestoneRepo = mock();
        TaskRepository taskRepo = mock();
        TaskHistoryRepository historyRepo = mock();
        UserProfileRepository profileRepo = mock();
        NotificationService notificationService = mock();
        WorkspaceEventPublisher publisher = mock();

        WorkspacePlanningService planningService = new WorkspacePlanningService(
            guard, teamMemberRepo, milestoneRepo, taskRepo, historyRepo, profileRepo, notificationService, publisher
        );

        UUID wsId = UUID.randomUUID();
        UUID teamId = UUID.randomUUID();
        UUID actorId = UUID.randomUUID();
        UUID outsiderId = UUID.randomUUID();
        SynergiaUserPrincipal actor = new SynergiaUserPrincipal(actorId, "lead@synergia.test", "USER");

        Workspace ws = new Workspace(wsId, UUID.randomUUID(), teamId, "Team Workspace");
        Challenge ch = new Challenge(
            ws.getChallengeId(), "ch-slug", null, actorId,
            new ChallengeCategory(UUID.randomUUID(), "software-systems", "Software", "Desc", 1),
            "Title", "Summary", "Problem statement long enough", "Outcome", "Deliverables"
        );
        WorkspaceAccessContext ctx = new WorkspaceAccessContext(ws, ch, "TEAM_LEAD", false, false, true, true);
        when(guard.requireCollaborationWrite(wsId, actor)).thenReturn(ctx);
        when(teamMemberRepo.findByTeamIdAndUserIdAndStatus(teamId, outsiderId, "ACTIVE")).thenReturn(Optional.empty());

        BadRequestException assigneeEx = assertThrows(BadRequestException.class, () ->
            planningService.createTask(
                wsId, actor,
                new CreateTaskRequest(null, "Audit sync", null, "HIGH", outsiderId, null, List.of())
            )
        );
        assertEquals("INVALID_ASSIGNEE", assigneeEx.getCode());

        UUID taskId = UUID.randomUUID();
        Task existing = new Task(taskId, wsId, null, "Initial", null, "MEDIUM", null, null, List.of(), actorId);
        when(taskRepo.findById(taskId)).thenReturn(Optional.of(existing));

        ConflictException staleEx = assertThrows(ConflictException.class, () ->
            planningService.updateTask(
                taskId, actor,
                new UpdateTaskRequest(null, false, "Updated", null, "DONE", null, null, false, null, null, 99L)
            )
        );
        assertEquals("STALE_DATA", staleEx.getCode());
    }

    @Test
    void catalogSeedJsonResourceContainsCompleteNormalizedShowcaseCatalog() {
        PlatformCatalogSeedSupport support = new PlatformCatalogSeedSupport(
            mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(),
            mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(),
            mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(),
            mock(), mock(), mock(), mock(), mock(), mock(), mock()
        );
        var bundle = new com.synergia.platform.common.config.CatalogSeedResourceProbe().load(support);
        assertEquals(14, bundle.fieldContextsBySlug().size());
        assertEquals(16, bundle.users().size());
        assertEquals(6, bundle.organizations().size());
        assertEquals(24, bundle.challenges().size());
        assertEquals(6, bundle.solutions().size());
    }

    private AppProperties testProperties() {
        return new AppProperties(
            new AppProperties.SeedProperties(false),
            new AppProperties.CorsProperties(List.of("http://localhost:5173")),
            new AppProperties.WsProperties(List.of("http://localhost:5173")),
            new AppProperties.JwtProperties(
                "synergia-unit-test-jwt-secret-key-at-least-32-bytes-long",
                "synergia-test",
                900L,
                604800L
            ),
            new AppProperties.CookieProperties(false, "Lax"),
            new AppProperties.RedisProperties(false),
            new AppProperties.StorageProperties("disabled", "./target", 10_485_760L, null),
            new AppProperties.MailProperties("none", "", "", "http://localhost:5173"),
            new AppProperties.ShowcaseProperties(false)
        );
    }
}
