package com.synergia.platform;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.synergia.platform.application.repository.ChallengeApplicationRepository;
import com.synergia.platform.challenge.api.ChallengeDtos.ChallengeStatusActionRequest;
import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.domain.ChallengeCategory;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.challenge.service.ChallengeService;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.RateLimiterService;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.decision.domain.DecisionRecord;
import com.synergia.platform.decision.repository.DecisionRecordRepository;
import com.synergia.platform.impact.api.SolutionDtos.ConfirmSolutionRequest;
import com.synergia.platform.impact.domain.Solution;
import com.synergia.platform.impact.repository.SolutionRepository;
import com.synergia.platform.impact.service.SolutionService;
import com.synergia.platform.organization.repository.InvitationRepository;
import com.synergia.platform.moderation.domain.Report;
import com.synergia.platform.moderation.repository.ReportRepository;
import com.synergia.platform.moderation.service.ModerationService;
import com.synergia.platform.moderation.service.ModerationService.ResolveReportRequest;
import com.synergia.platform.notification.domain.Notification;
import com.synergia.platform.organization.repository.OrganizationMemberRepository;
import com.synergia.platform.organization.service.OrganizationService;
import com.synergia.platform.team.api.TeamDtos.TeamInvitationRequest;
import com.synergia.platform.team.api.TeamDtos.UpdateTeamMemberRequest;
import com.synergia.platform.team.domain.Team;
import com.synergia.platform.team.domain.TeamMember;
import com.synergia.platform.team.repository.TeamMemberRepository;
import com.synergia.platform.team.repository.TeamRepository;
import com.synergia.platform.team.service.TeamService;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
import com.synergia.platform.research.domain.ResearchItem;
import com.synergia.platform.research.repository.ResearchItemRepository;
import com.synergia.platform.workspace.api.WorkspaceDtos.CreateDecisionRequest;
import com.synergia.platform.workspace.api.WorkspaceDtos.CreateResearchItemRequest;
import com.synergia.platform.workspace.domain.Workspace;
import com.synergia.platform.workspace.service.WorkspaceAccessGuard;
import com.synergia.platform.workspace.service.WorkspaceAccessGuard.WorkspaceAccessContext;
import com.synergia.platform.workspace.service.WorkspaceEventPublisher;
import com.synergia.platform.workspace.service.WorkspaceKnowledgeService;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.core.StringRedisTemplate;

class ShowcaseAndAuthorizationUnitTest {

    @Test
    void teamLeadCannotInviteOrPromoteMemberToEvaluator() {
        TeamRepository teamRepo = mock();
        TeamMemberRepository memberRepo = mock();
        ChallengeRepository challengeRepo = mock();
        InvitationRepository invitationRepo = mock();
        UserRepository userRepo = mock();
        ObjectProvider<StringRedisTemplate> noRedis = mock();
        when(noRedis.getIfAvailable()).thenReturn(null);

        TeamService teamService = new TeamService(
            teamRepo, memberRepo, mock(), challengeRepo, mock(), mock(), invitationRepo, userRepo, mock(),
            mock(), mock(), mock(), mock(), mock(), mock(), mock(), new RateLimiterService(noRedis)
        );

        UUID teamId = UUID.randomUUID();
        UUID challengeId = UUID.randomUUID();
        UUID leadId = UUID.randomUUID();
        UUID targetUserId = UUID.randomUUID();

        Team team = new Team(teamId, challengeId, "Test Squad", "Desc", leadId, 4, "SYN-TESTCODE1234");
        Challenge ch = new Challenge(
            challengeId, "ch-team", null, UUID.randomUUID(),
            new ChallengeCategory(UUID.randomUUID(), "software-systems", "Software", "Desc", 1),
            "Team Challenge", "Summary", "Problem statement long enough", "Outcome", "Deliverables"
        );
        ch.setParticipationMode("TEAM");
        User invitee = new User(targetUserId, "peer@synergia.test", "peer@synergia.test", "hash", "USER");

        when(teamRepo.findById(teamId)).thenReturn(Optional.of(team));
        when(challengeRepo.findById(challengeId)).thenReturn(Optional.of(ch));
        when(memberRepo.findByTeamIdAndUserIdAndStatus(teamId, leadId, "ACTIVE"))
            .thenReturn(Optional.of(new TeamMember(UUID.randomUUID(), teamId, leadId, "TEAM_LEAD", null)));
        when(memberRepo.countByTeamIdAndStatus(teamId, "ACTIVE")).thenReturn(1L);
        when(userRepo.findByNormalizedEmail("peer@synergia.test")).thenReturn(Optional.of(invitee));
        when(memberRepo.findByTeamIdAndUserIdAndStatus(teamId, targetUserId, "ACTIVE")).thenReturn(Optional.empty());
        when(invitationRepo.existsByResourceTypeAndResourceIdAndInviteeEmailIgnoreCaseAndStatus(
            "TEAM", teamId, "peer@synergia.test", "PENDING")).thenReturn(false);

        assertThrows(ForbiddenActionException.class, () ->
            teamService.inviteToTeam(teamId, leadId, new TeamInvitationRequest("peer@synergia.test", "EVALUATOR", null))
        );

        TeamMember existingMember = new TeamMember(UUID.randomUUID(), teamId, targetUserId, "CONTRIBUTOR", null);
        when(memberRepo.findByTeamIdAndUserIdAndStatus(teamId, targetUserId, "ACTIVE"))
            .thenReturn(Optional.of(existingMember));

        assertThrows(ForbiddenActionException.class, () ->
            teamService.updateMember(teamId, targetUserId, leadId, new UpdateTeamMemberRequest("EVALUATOR", null))
        );
    }

    @Test
    void joinByInviteCodeBlocksInviteOnlyAndOrgScopedNonMembers() {
        TeamRepository teamRepo = mock();
        TeamMemberRepository memberRepo = mock();
        ChallengeRepository challengeRepo = mock();
        ChallengeService challengeService = mock();
        ChallengeApplicationRepository appRepo = mock();
        InvitationRepository invitationRepo = mock();
        OrganizationMemberRepository orgMemberRepo = mock();
        ObjectProvider<StringRedisTemplate> noRedis = mock();
        when(noRedis.getIfAvailable()).thenReturn(null);
        doThrow(new ForbiddenActionException("Not a manager")).when(challengeService).requireCanManage(any(), any());

        TeamService teamService = new TeamService(
            teamRepo, memberRepo, mock(), challengeRepo, challengeService, appRepo, invitationRepo, mock(), mock(),
            mock(), mock(), mock(), mock(), mock(), mock(), orgMemberRepo, new RateLimiterService(noRedis)
        );

        UUID userId = UUID.randomUUID();
        UUID orgId = UUID.randomUUID();
        UUID challengeId = UUID.randomUUID();
        UUID teamId = UUID.randomUUID();

        Team team = new Team(teamId, challengeId, "Private Team", null, UUID.randomUUID(), 4, "SYN-123456789012");
        Challenge challenge = new Challenge(
            challengeId, "private-ch", orgId, UUID.randomUUID(),
            new ChallengeCategory(UUID.randomUUID(), "software-systems", "Software", "Desc", 1),
            "Org Only Challenge", "Summary", "Problem statement details long enough", "Outcome", "Deliverables"
        );
        challenge.setStatus("PUBLISHED");
        challenge.setParticipationMode("TEAM");
        challenge.setVisibility("INVITE_ONLY");

        when(teamRepo.findByInviteCode("SYN-123456789012")).thenReturn(Optional.of(team));
        when(challengeRepo.findById(challengeId)).thenReturn(Optional.of(challenge));
        when(invitationRepo.findByInviteeUserIdAndStatusOrderByCreatedAtDesc(userId, "PENDING")).thenReturn(List.of());

        assertThrows(ForbiddenActionException.class, () ->
            teamService.joinByInviteCode("SYN-123456789012", userId)
        );

        challenge.setVisibility("ORGANIZATION");
        when(orgMemberRepo.findByOrganizationIdAndUserIdAndStatus(orgId, userId, "ACTIVE")).thenReturn(Optional.empty());
        assertThrows(ForbiddenActionException.class, () ->
            teamService.joinByInviteCode("SYN-123456789012", userId)
        );
    }

    @Test
    void challengeServiceBlocksNonModeratorDoublePublishBypassFromPendingReview() {
        ChallengeRepository challengeRepo = mock();
        OrganizationService orgService = mock();

        ChallengeService service = new ChallengeService(
            challengeRepo, mock(), mock(), mock(), mock(), mock(), mock(),
            orgService, mock(), mock(), mock(), mock(), false
        );

        UUID creatorId = UUID.randomUUID();
        UUID challengeId = UUID.randomUUID();
        SynergiaUserPrincipal creator = new SynergiaUserPrincipal(creatorId, "creator@synergia.test", "USER");

        Challenge pending = new Challenge(
            challengeId, "pending-ch", null, creatorId,
            new ChallengeCategory(UUID.randomUUID(), "public-services", "Public", "Desc", 1),
            "Pending Review Challenge", "Summary", "Problem statement long enough", "Outcome", "Deliverables"
        );
        pending.setStatus("PENDING_REVIEW");

        when(challengeRepo.findWithCategoryById(challengeId)).thenReturn(Optional.of(pending));

        assertThrows(ForbiddenActionException.class, () ->
            service.publish(challengeId, creator, new ChallengeStatusActionRequest("Try bypass", false))
        );
    }

    @Test
    void solutionServiceBlocksConfirmationOnShowcaseSolutionsAndProtectsPrivateContributions() {
        SolutionRepository solutionRepo = mock();
        ChallengeRepository challengeRepo = mock();
        UserProfileRepository profileRepo = mock();
        UserRepository userRepo = mock();
        ChallengeService challengeService = mock();

        SolutionService service = new SolutionService(
            solutionRepo, mock(), mock(), mock(), mock(), challengeRepo, challengeService,
            mock(), mock(), mock(), mock(), mock(), profileRepo, userRepo, mock()
        );

        UUID solutionId = UUID.randomUUID();
        UUID challengeId = UUID.randomUUID();
        UUID adminId = UUID.randomUUID();
        SynergiaUserPrincipal admin = new SynergiaUserPrincipal(adminId, "admin@synergia.test", "PLATFORM_ADMIN");

        Solution showcaseSolution = new Solution(
            solutionId, "illustrative-sol", challengeId, UUID.randomUUID(), UUID.randomUUID(), null,
            "Illustrative Showcase Solution", "Summary text", "Validation notes", "Lessons", "Future",
            null, "PUBLIC", "EVIDENCE_ATTACHED", true, adminId
        );
        showcaseSolution.setShowcase(true);

        Challenge ch = new Challenge(
            challengeId, "showcase-ch", null, adminId,
            new ChallengeCategory(UUID.randomUUID(), "software-systems", "Software", "Desc", 1),
            "Showcase Challenge", "Summary", "Problem statement long enough", "Outcome", "Deliverables"
        );
        when(solutionRepo.findById(solutionId)).thenReturn(Optional.of(showcaseSolution));
        when(challengeRepo.findById(challengeId)).thenReturn(Optional.of(ch));

        BadRequestException ex = assertThrows(BadRequestException.class, () ->
            service.confirmSolution(solutionId, admin, new ConfirmSolutionRequest("PUBLISHER_CONFIRMED", List.of()))
        );
        assertEquals("SHOWCASE_IMMUTABLE", ex.getCode());

        // Private profile contributions must not leak to anonymous or unrelated callers
        UUID privateUserId = UUID.randomUUID();
        User privateUser = new User(privateUserId, "priv@synergia.test", "priv@synergia.test", "hash", "USER");
        UserProfile privateProfile = new UserProfile(privateUser, "private-builder", "Private Builder");
        privateProfile.setVisibility("PRIVATE");

        when(profileRepo.findByUsername("private-builder")).thenReturn(Optional.of(privateProfile));
        when(userRepo.findById(privateUserId)).thenReturn(Optional.of(privateUser));

        assertThrows(ResourceNotFoundException.class, () ->
            service.listContributionsForUsername("private-builder", Optional.empty())
        );
        SynergiaUserPrincipal unrelated = new SynergiaUserPrincipal(UUID.randomUUID(), "other@synergia.test", "USER");
        assertThrows(ResourceNotFoundException.class, () ->
            service.listContributionsForUsername("private-builder", Optional.of(unrelated))
        );
    }

    @Test
    void notificationEntityClampsOversizedFieldsWithoutOverflow() {
        String longTitle = "T".repeat(260);
        String longBody = "B".repeat(750);
        String longUrl = "/" + "a".repeat(600);

        Notification n = new Notification(
            UUID.randomUUID(), UUID.randomUUID(), "WORKSPACE", longTitle, longBody, longUrl, Map.of()
        );

        assertEquals(200, n.getTitle().length());
        assertEquals(600, n.getBody().length());
        assertEquals(512, n.getActionUrl().length());
        assertTrue(n.getTitle().endsWith("..."));
        assertTrue(n.getBody().endsWith("..."));
    }

    @Test
    void moderationServicePreventsModeratorFromRestrictingPeerModeratorOrAdmin() {
        ReportRepository reportRepo = mock();
        UserRepository userRepo = mock();
        ObjectProvider<StringRedisTemplate> noRedis = mock();
        when(noRedis.getIfAvailable()).thenReturn(null);

        ModerationService service = new ModerationService(
            reportRepo, mock(), mock(), mock(), mock(), userRepo, mock(), mock(), mock(), mock(),
            new RateLimiterService(noRedis), mock(), mock(), mock()
        );

        UUID modId = UUID.randomUUID();
        UUID adminTargetId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();
        SynergiaUserPrincipal moderator = new SynergiaUserPrincipal(modId, "mod@synergia.test", "MODERATOR");

        Report report = new Report(reportId, UUID.randomUUID(), "PROFILE", adminTargetId, "Test", "Details");
        User adminTarget = new User(adminTargetId, "admin@synergia.test", "admin@synergia.test", "hash", "PLATFORM_ADMIN");

        when(reportRepo.findById(reportId)).thenReturn(Optional.of(report));
        when(userRepo.findById(adminTargetId)).thenReturn(Optional.of(adminTarget));

        assertThrows(ForbiddenActionException.class, () ->
            service.resolveReport(reportId, moderator, new ResolveReportRequest("RESTRICT_ACCOUNT", "Attempting restriction on admin."))
        );
    }

    @Test
    void workspaceKnowledgeAddDecisionFlushesNewRecordBeforeSupersedingOld() {
        WorkspaceAccessGuard guard = mock();
        DecisionRecordRepository decisionRepo = mock();
        UserProfileRepository profileRepo = mock();
        AuditService auditService = mock();
        WorkspaceEventPublisher publisher = mock();

        WorkspaceKnowledgeService service = new WorkspaceKnowledgeService(
            guard, mock(), decisionRepo, mock(), profileRepo, auditService, publisher
        );

        UUID wsId = UUID.randomUUID();
        UUID actorId = UUID.randomUUID();
        UUID oldDecisionId = UUID.randomUUID();
        SynergiaUserPrincipal actor = new SynergiaUserPrincipal(actorId, "lead@synergia.test", "USER");

        Workspace ws = new Workspace(wsId, UUID.randomUUID(), UUID.randomUUID(), "Workspace");
        Challenge ch = new Challenge(
            ws.getChallengeId(), "ch-slug", null, actorId,
            new ChallengeCategory(UUID.randomUUID(), "software-systems", "Software", "Desc", 1),
            "Title", "Summary", "Problem statement long enough", "Outcome", "Deliverables"
        );
        when(guard.requireCollaborationWrite(wsId, actor))
            .thenReturn(new WorkspaceAccessContext(ws, ch, "TEAM_LEAD", false, false, true, true));

        DecisionRecord oldRec = new DecisionRecord(
            oldDecisionId, wsId, "ADR-001", "Context", "Old decision", null, null, "ACCEPTED", actorId
        );
        when(decisionRepo.findById(oldDecisionId)).thenReturn(Optional.of(oldRec));
        when(profileRepo.findById(actorId)).thenReturn(Optional.empty());

        var created = service.addDecision(wsId, actor, new CreateDecisionRequest(
            "ADR-002", "Updated context", "New decision", null, null, "ACCEPTED", oldDecisionId
        ));

        InOrder inOrder = inOrder(decisionRepo);
        inOrder.verify(decisionRepo).saveAndFlush(any(DecisionRecord.class));
        inOrder.verify(decisionRepo).save(oldRec);
        assertEquals(created.id(), oldRec.getSupersededById());
        assertEquals("SUPERSEDED", oldRec.getStatus());
    }

    @Test
    void workspaceKnowledgeAddResearchItemAllowsNotesWithoutUrlAndRejectsBlankSource() {
        WorkspaceAccessGuard guard = mock();
        ResearchItemRepository researchRepo = mock();
        UserProfileRepository profileRepo = mock();
        WorkspaceEventPublisher publisher = mock();

        WorkspaceKnowledgeService service = new WorkspaceKnowledgeService(
            guard, researchRepo, mock(), mock(), profileRepo, mock(), publisher
        );

        UUID wsId = UUID.randomUUID();
        UUID actorId = UUID.randomUUID();
        SynergiaUserPrincipal actor = new SynergiaUserPrincipal(actorId, "lead@synergia.test", "USER");
        when(profileRepo.findById(actorId)).thenReturn(Optional.empty());

        var saved = service.addResearchItem(wsId, actor, new CreateResearchItemRequest(
            "Dharwad PHC Night Shift Interview",
            null,
            null,
            "Spoke with 4 night-shift nurses about bedside concentrator sieve pressure logs.",
            "INTERVIEW",
            List.of("field-notes"),
            null
        ));
        assertEquals("Dharwad PHC Night Shift Interview", saved.title());
        assertNull(saved.url());
        verify(researchRepo).save(any(ResearchItem.class));

        BadRequestException emptyEx = assertThrows(BadRequestException.class, () ->
            service.addResearchItem(wsId, actor, new CreateResearchItemRequest(
                "Missing Source Stub", null, null, "   ", "DOCUMENT", List.of(), "  "
            ))
        );
        assertEquals("MISSING_SOURCE", emptyEx.getCode());
    }
}
