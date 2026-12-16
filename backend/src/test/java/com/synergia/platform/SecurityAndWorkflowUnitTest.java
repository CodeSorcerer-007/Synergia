package com.synergia.platform;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.synergia.platform.administration.service.AdminAndDashboardService;
import com.synergia.platform.administration.service.AdminAndDashboardService.ModerateChallengeRequest;
import com.synergia.platform.administration.service.AdminAndDashboardService.UpdateUserAdminRequest;
import com.synergia.platform.attachment.domain.Attachment;
import com.synergia.platform.attachment.repository.AttachmentRepository;
import com.synergia.platform.attachment.service.AttachmentService;
import com.synergia.platform.auth.repository.RefreshSessionRepository;
import com.synergia.platform.challenge.api.ChallengeDtos.ChallengeStatusActionRequest;
import com.synergia.platform.challenge.api.ChallengeDtos.UpdateChallengeRequest;
import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.domain.ChallengeCategory;
import com.synergia.platform.challenge.domain.EvaluationCriterion;
import com.synergia.platform.challenge.repository.*;
import com.synergia.platform.challenge.service.ChallengeService;
import com.synergia.platform.auth.api.DevDemoController;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.config.AppProperties;
import com.synergia.platform.common.config.DevSeedInitializer;
import com.synergia.platform.common.config.PlatformCatalogSeedSupport;
import com.synergia.platform.common.config.ShowcaseCatalogInitializer;
import com.synergia.platform.common.email.EmailDeliveryService;
import com.synergia.platform.common.email.EmailDeliveryService.DeliveryResult;
import com.synergia.platform.common.events.OutboxEvent;
import com.synergia.platform.common.events.OutboxEventRepository;
import com.synergia.platform.common.events.OutboxProcessor;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.InvalidStateTransitionException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.RateLimiterService;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.storage.FileStorageAdapter;
import com.synergia.platform.common.storage.FileStorageAdapter.StoredObjectMetadata;
import com.synergia.platform.discussion.domain.TaskComment;
import com.synergia.platform.discussion.repository.TaskCommentRepository;
import com.synergia.platform.moderation.domain.Report;
import com.synergia.platform.moderation.repository.ReportRepository;
import com.synergia.platform.moderation.service.ModerationService;
import com.synergia.platform.moderation.service.ModerationService.CreateReportRequest;
import com.synergia.platform.moderation.service.ModerationService.ResolveReportRequest;
import com.synergia.platform.notification.service.NotificationService;
import com.synergia.platform.organization.repository.OrganizationRepository;
import com.synergia.platform.organization.service.OrganizationService;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
import com.synergia.platform.workspace.service.WorkspaceAccessGuard;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;

class SecurityAndWorkflowUnitTest {

    @Test
    void outboxProcessorRetriesOnFailedEmailDeliveryAndProcessesSkippedOrSent() {
        OutboxEventRepository outboxRepo = mock();
        EmailDeliveryService emailService = mock();
        OutboxProcessor processor = new OutboxProcessor(outboxRepo, emailService);

        OutboxEvent failedEvent = new OutboxEvent(
            UUID.randomUUID(),
            "SEND_EMAIL",
            Map.of("to", "builder@example.org", "subject", "Alert", "body", "Hello")
        );
        OutboxEvent skippedEvent = new OutboxEvent(
            UUID.randomUUID(),
            "SEND_EMAIL",
            Map.of("to", "other@example.org", "subject", "Alert", "body", "Hello")
        );

        when(outboxRepo.lockNextPendingBatch()).thenReturn(List.of(failedEvent, skippedEvent));
        when(emailService.sendTransactionalEmail("builder@example.org", "Alert", "Hello"))
            .thenReturn(new DeliveryResult(false, "resend", "FAILED"));
        when(emailService.sendTransactionalEmail("other@example.org", "Alert", "Hello"))
            .thenReturn(new DeliveryResult(false, "none", "SKIPPED_UNCONFIGURED"));

        processor.processPending();

        assertEquals("PENDING", failedEvent.getStatus());
        assertEquals(1, failedEvent.getAttempts());
        assertEquals("PROCESSED", skippedEvent.getStatus());
        verify(outboxRepo).save(failedEvent);
        verify(outboxRepo).save(skippedEvent);
    }

    @Test
    void attachmentServiceValidatesWebpMagicHeaderStrictly() {
        AttachmentRepository attachmentRepo = mock();
        FileStorageAdapter storageAdapter = mock();
        WorkspaceAccessGuard accessGuard = mock();
        UserProfileRepository profileRepo = mock();
        AuditService auditService = mock();
        AppProperties props = new AppProperties(
            null, null, null, null, null, null,
            new AppProperties.StorageProperties("local", "E:/tmp/synergia", 10_485_760L, null),
            null, null
        );
        AttachmentService service = new AttachmentService(
            attachmentRepo, storageAdapter, accessGuard, profileRepo, props, auditService
        );

        UUID workspaceId = UUID.randomUUID();
        UUID uploaderId = UUID.randomUUID();
        SynergiaUserPrincipal actor = new SynergiaUserPrincipal(uploaderId, "u@synergia.local", "USER");
        when(storageAdapter.isEnabled()).thenReturn(true);

        MockMultipartFile spoofedWebp = new MockMultipartFile(
            "file", "fake.webp", "image/webp", new byte[] { 'R', 'I', 'F', 'F', 1, 2, 3, 4, 'A', 'V', 'I', ' ' }
        );
        BadRequestException ex = assertThrows(BadRequestException.class,
            () -> service.uploadToWorkspace(workspaceId, actor, spoofedWebp));
        assertEquals("INVALID_FILE_SIGNATURE", ex.getCode());

        byte[] validWebpBytes = new byte[] { 'R', 'I', 'F', 'F', 16, 0, 0, 0, 'W', 'E', 'B', 'P', 'V', 'P', '8', ' ' };
        MockMultipartFile validWebp = new MockMultipartFile("file", "diagram.webp", "image/webp", validWebpBytes);
        when(storageAdapter.store(anyString(), eq("image/webp"), eq((long) validWebpBytes.length), any()))
            .thenReturn(new StoredObjectMetadata("uploads/diagram.webp", "local", validWebpBytes.length, "sha256"));
        when(profileRepo.findById(uploaderId)).thenReturn(Optional.empty());

        var res = service.uploadToWorkspace(workspaceId, actor, validWebp);
        assertEquals("diagram.webp", res.displayFilename());
        assertEquals("image/webp", res.mimeType());
        verify(attachmentRepo).save(any());
    }

    @Test
    void adminServiceBlocksSelfDemotionAndLastPlatformAdminDeactivation() {
        UserRepository userRepo = mock();
        UserProfileRepository profileRepo = mock();
        RefreshSessionRepository refreshRepo = mock();
        AuditService auditService = mock();
        ChallengeRepository challengeRepo = mock();
        NotificationService notificationService = mock();

        AdminAndDashboardService adminService = new AdminAndDashboardService(
            userRepo, profileRepo, mock(), mock(), mock(), challengeRepo, mock(),
            mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(),
            mock(), notificationService, mock(), mock(), refreshRepo, auditService
        );

        UUID adminId = UUID.randomUUID();
        SynergiaUserPrincipal adminPrincipal = new SynergiaUserPrincipal(adminId, "admin@synergia.local", "PLATFORM_ADMIN");
        User adminUser = new User(adminId, "admin@synergia.local", "admin@synergia.local", "hash", "PLATFORM_ADMIN");
        when(userRepo.findById(adminId)).thenReturn(Optional.of(adminUser));

        BadRequestException selfEx = assertThrows(BadRequestException.class,
            () -> adminService.updateUserByAdmin(adminId, adminPrincipal, new UpdateUserAdminRequest("USER", null)));
        assertEquals("SELF_GOVERNANCE_BLOCKED", selfEx.getCode());

        UUID otherAdminId = UUID.randomUUID();
        User otherAdmin = new User(otherAdminId, "other@synergia.local", "other@synergia.local", "hash", "PLATFORM_ADMIN");
        when(userRepo.findById(otherAdminId)).thenReturn(Optional.of(otherAdmin));
        when(userRepo.countByPlatformRoleAndStatus("PLATFORM_ADMIN", "ACTIVE")).thenReturn(1L);

        BadRequestException lastAdminEx = assertThrows(BadRequestException.class,
            () -> adminService.updateUserByAdmin(otherAdminId, adminPrincipal, new UpdateUserAdminRequest(null, "DEACTIVATED")));
        assertEquals("LAST_PLATFORM_ADMIN", lastAdminEx.getCode());
    }

    @Test
    void adminServiceChallengeModerationUpdatesStatusAndNotifiesCreator() {
        ChallengeRepository challengeRepo = mock();
        NotificationService notificationService = mock();
        AuditService auditService = mock();

        AdminAndDashboardService adminService = new AdminAndDashboardService(
            mock(), mock(), mock(), mock(), mock(), challengeRepo, mock(),
            mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(),
            mock(), notificationService, mock(), mock(), mock(), auditService
        );

        UUID challengeId = UUID.randomUUID();
        UUID creatorId = UUID.randomUUID();
        ChallengeCategory cat = new ChallengeCategory(UUID.randomUUID(), "civic-tech", "Civic Tech", "Desc", 1);
        Challenge pending = new Challenge(
            challengeId, "pending-sensor", UUID.randomUUID(), creatorId, cat,
            "Pending Sensor Challenge", "Summary", "Problem statement details", "Outcome", "Deliverables"
        );
        pending.setStatus("PENDING_REVIEW");
        when(challengeRepo.findById(challengeId)).thenReturn(Optional.of(pending));

        SynergiaUserPrincipal admin = new SynergiaUserPrincipal(UUID.randomUUID(), "admin@synergia.local", "PLATFORM_ADMIN");
        adminService.decideChallengeModeration(challengeId, admin, new ModerateChallengeRequest("REJECT", "Clarify rubric weights"));

        assertEquals("REJECTED", pending.getStatus());
        assertEquals("Clarify rubric weights", pending.getModerationNote());
        verify(notificationService).notifyUser(eq(creatorId), eq("MODERATION"), contains("requires changes"), contains("Clarify rubric weights"), anyString(), anyMap());
    }

    @Test
    void moderationServiceValidatesTargetExistenceAndRestrictsCommentAuthorOnlyIfNonAdmin() {
        ReportRepository reportRepo = mock();
        ChallengeRepository challengeRepo = mock();
        TaskCommentRepository commentRepo = mock();
        UserRepository userRepo = mock();
        UserProfileRepository profileRepo = mock();
        RefreshSessionRepository refreshRepo = mock();
        RateLimiterService rateLimiter = mock();
        AuditService auditService = mock();

        ModerationService service = new ModerationService(
            reportRepo, challengeRepo, mock(), commentRepo, mock(), userRepo, profileRepo,
            mock(), mock(), mock(), rateLimiter, mock(), refreshRepo, auditService
        );

        UUID reporterId = UUID.randomUUID();
        UUID missingId = UUID.randomUUID();
        when(challengeRepo.existsById(missingId)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class,
            () -> service.createReport(reporterId, new CreateReportRequest("CHALLENGE", missingId, "Spam", "Details")));

        UUID commentId = UUID.randomUUID();
        UUID authorId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();
        Report commentReport = new Report(reportId, reporterId, "COMMENT", commentId, "Abusive comment", "Details");
        TaskComment comment = new TaskComment(commentId, UUID.randomUUID(), UUID.randomUUID(), authorId, null, "Bad text");
        User author = new User(authorId, "bad@synergia.local", "bad@synergia.local", "hash", "USER");

        when(reportRepo.findById(reportId)).thenReturn(Optional.of(commentReport));
        when(commentRepo.findById(commentId)).thenReturn(Optional.of(comment));
        when(userRepo.findById(authorId)).thenReturn(Optional.of(author));
        when(profileRepo.findById(reporterId)).thenReturn(Optional.of(new UserProfile(new User(reporterId, "r@synergia.local", "r@synergia.local", "h", "USER"), "reporter", "Reporter")));

        SynergiaUserPrincipal moderator = new SynergiaUserPrincipal(UUID.randomUUID(), "mod@synergia.local", "MODERATOR");
        var resolved = service.resolveReport(reportId, moderator, new ResolveReportRequest("RESTRICT_ACCOUNT", "Policy violation"));

        assertEquals("RESOLVED", resolved.status());
        assertEquals("RESTRICTED", author.getStatus());
        verify(refreshRepo).revokeAllActiveForUser(authorId);
    }

    @Test
    void challengeServiceEnforcesSoloTeamCapAndReviewWorkflowTransitions() {
        ChallengeRepository chRepo = mock();
        ChallengeCategoryRepository catRepo = mock();
        ChallengeTagRepository tagRepo = mock();
        ChallengeRequiredSkillRepository reqSkillRepo = mock();
        EvaluationCriterionRepository criterionRepo = mock();
        OrganizationRepository orgRepo = mock();
        OrganizationService orgService = mock();
        UserProfileRepository profileRepo = mock();
        AuditService auditService = mock();

        ChallengeService service = new ChallengeService(
            chRepo, catRepo, tagRepo, reqSkillRepo, criterionRepo, orgRepo, mock(),
            orgService, mock(), profileRepo, mock(), auditService, false
        );

        UUID challengeId = UUID.randomUUID();
        UUID creatorId = UUID.randomUUID();
        ChallengeCategory cat = new ChallengeCategory(UUID.randomUUID(), "civic-tech", "Civic Tech", "Desc", 1);
        Challenge challenge = new Challenge(
            challengeId, "solo-check", null, creatorId, cat,
            "Solo Challenge Check", "Summary of challenge", "Detailed problem statement for solo check.", "Outcome", "Deliverables"
        );
        challenge.setStatus("DRAFT");
        challenge.setMaxTeamSize(4);
        challenge.setParticipationMode("TEAM");

        when(chRepo.findWithCategoryById(challengeId)).thenReturn(Optional.of(challenge));
        when(tagRepo.findByChallengeId(challengeId)).thenReturn(List.of());
        when(reqSkillRepo.findByChallengeId(challengeId)).thenReturn(List.of());
        when(criterionRepo.findByChallengeIdOrderBySortOrderAsc(challengeId)).thenReturn(List.of(
            new EvaluationCriterion(UUID.randomUUID(), challengeId, "Quality", "Code quality", 10, 100, 0)
        ));
        when(profileRepo.findById(creatorId)).thenReturn(Optional.empty());

        UpdateChallengeRequest switchSolo = new UpdateChallengeRequest(
            null, null, null, null, null, null, null, null, null, null,
            "SOLO", null, null, null, null, 5, null, null, null, null,
            null, null, null, null, null, null, null
        );
        service.update(challengeId, creatorId, switchSolo);
        assertEquals("SOLO", challenge.getParticipationMode());
        assertEquals(1, challenge.getMaxTeamSize());

        SynergiaUserPrincipal creatorPrincipal = new SynergiaUserPrincipal(creatorId, "c@synergia.local", "USER");
        service.publish(challengeId, creatorPrincipal, new ChallengeStatusActionRequest("Ready for review", true));
        assertEquals("PENDING_REVIEW", challenge.getStatus());

        assertThrows(InvalidStateTransitionException.class,
            () -> service.reopenDraftFromRejected(challengeId, creatorPrincipal));

        challenge.setStatus("REJECTED");
        service.reopenDraftFromRejected(challengeId, creatorPrincipal);
        assertEquals("DRAFT", challenge.getStatus());
    }

    @Test
    void seedInitializersDelegateAppropriatelyAndGuardIdempotency() {
        PlatformCatalogSeedSupport seedSupport = mock();
        when(seedSupport.seedCatalog(true, DevSeedInitializer.DEV_PASSWORD)).thenReturn(true);
        when(seedSupport.seedCatalog(false, null)).thenReturn(true);

        DevSeedInitializer devInitializer = new DevSeedInitializer(seedSupport);
        ShowcaseCatalogInitializer showcaseInitializer = new ShowcaseCatalogInitializer(seedSupport);

        devInitializer.run(null);
        showcaseInitializer.run(null);

        verify(seedSupport).seedCatalog(true, DevSeedInitializer.DEV_PASSWORD);
        verify(seedSupport).seedCatalog(false, null);

        UserRepository userRepo = mock();
        OrganizationRepository orgRepo = mock();
        ChallengeRepository chRepo = mock();
        PasswordEncoder encoder = mock();
        PlatformCatalogSeedSupport guarded = new PlatformCatalogSeedSupport(
            userRepo, mock(), mock(), mock(), mock(), orgRepo, mock(), mock(), chRepo,
            mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(),
            mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(), mock(),
            mock(), mock(), mock(), mock(), mock(), mock(), encoder
        );

        when(orgRepo.count()).thenReturn(1L);
        assertFalse(guarded.seedCatalog(false, null));
        verifyNoInteractions(encoder);

        when(orgRepo.count()).thenReturn(0L);
        when(chRepo.count()).thenReturn(3L);
        assertFalse(guarded.seedCatalog(false, null));
        verifyNoInteractions(encoder);

        when(chRepo.count()).thenReturn(0L);
        when(userRepo.count()).thenReturn(2L);
        assertFalse(guarded.seedCatalog(true, DevSeedInitializer.DEV_PASSWORD));
        verifyNoInteractions(encoder);

        var demoController = new DevDemoController();
        var demoAccounts = demoController.demoAccounts();
        assertEquals(DevSeedInitializer.DEV_PASSWORD, demoAccounts.password());
        assertEquals(5, demoAccounts.accounts().size());
        assertTrue(demoAccounts.accounts().stream().anyMatch(a -> "civic@synergia.local".equals(a.email()) && a.label().contains("Kerala Relief")));
    }

    @Test
    void attachmentServiceResolveDownloadAccessHandlesSignedUrlStreamAndForbidden() {
        AttachmentRepository attachmentRepo = mock();
        FileStorageAdapter storageAdapter = mock();
        WorkspaceAccessGuard accessGuard = mock();
        UserProfileRepository profileRepo = mock();
        AuditService auditService = mock();
        AppProperties props = new AppProperties(
            null, null, null, null, null, null,
            new AppProperties.StorageProperties("r2", "E:/tmp/synergia", 10_485_760L, null),
            null, null
        );
        AttachmentService service = new AttachmentService(
            attachmentRepo, storageAdapter, accessGuard, profileRepo, props, auditService
        );

        UUID wsId = UUID.randomUUID();
        UUID attId = UUID.randomUUID();
        UUID memberId = UUID.randomUUID();
        UUID outsiderId = UUID.randomUUID();
        SynergiaUserPrincipal member = new SynergiaUserPrincipal(memberId, "m@synergia.local", "USER");
        SynergiaUserPrincipal outsider = new SynergiaUserPrincipal(outsiderId, "o@synergia.local", "USER");

        Attachment att = new Attachment(
            attId, "uploads/2026/12/spec.md", "r2", "concentrator-spec.md", "text/markdown",
            1024L, "sha256hex", memberId, "WORKSPACE", wsId, "WORKSPACE"
        );
        when(attachmentRepo.findById(attId)).thenReturn(Optional.of(att));
        when(storageAdapter.createSignedDownloadUrl("uploads/2026/12/spec.md", "concentrator-spec.md"))
            .thenReturn(Optional.of("https://s3.us-east-005.backblazeb2.com/bucket/signed"))
            .thenReturn(Optional.empty());

        var signedRes = service.resolveDownloadAccess(attId, member);
        assertEquals("SIGNED_URL", signedRes.mode());
        assertEquals("https://s3.us-east-005.backblazeb2.com/bucket/signed", signedRes.signedUrl());
        assertEquals("concentrator-spec.md", signedRes.filename());

        var localRes = service.resolveDownloadAccess(attId, member);
        assertEquals("STREAM", localRes.mode());
        assertNull(localRes.signedUrl());
        verify(storageAdapter, never()).openStream(anyString());

        when(accessGuard.requireReadAccess(wsId, outsider))
            .thenThrow(new ForbiddenActionException("Workspace membership required."));
        assertThrows(ForbiddenActionException.class, () -> service.resolveDownloadAccess(attId, outsider));
    }
}
