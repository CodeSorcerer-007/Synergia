package com.synergia.platform.team.service;

import com.synergia.platform.application.repository.ChallengeApplicationRepository;
import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.challenge.service.ChallengeService;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ConflictException;
import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.RateLimiterService;
import com.synergia.platform.common.security.RealtimeSessionRegistry;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.security.UserAuthStateService;
import com.synergia.platform.organization.repository.OrganizationMemberRepository;
import com.synergia.platform.workspace.service.WorkspaceAccessGuard;
import com.synergia.platform.common.security.TokenHashUtil;
import com.synergia.platform.notification.service.NotificationService;
import com.synergia.platform.organization.domain.Invitation;
import com.synergia.platform.evaluation.repository.EvaluatorAssignmentRepository;
import com.synergia.platform.organization.repository.InvitationRepository;
import com.synergia.platform.team.api.TeamDtos.*;
import com.synergia.platform.team.domain.Team;
import com.synergia.platform.team.domain.TeamMember;
import com.synergia.platform.team.repository.TeamMemberRepository;
import com.synergia.platform.team.repository.TeamRepository;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
import com.synergia.platform.workspace.domain.Workspace;
import com.synergia.platform.workspace.repository.WorkspaceRepository;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TeamService {

    private static final SecureRandom INVITE_RANDOM = new SecureRandom();
    private static final String INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final WorkspaceRepository workspaceRepository;
    private final ChallengeRepository challengeRepository;
    private final ChallengeService challengeService;
    private final ChallengeApplicationRepository applicationRepository;
    private final InvitationRepository invitationRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final EvaluatorAssignmentRepository evaluatorAssignmentRepository;
    private final RealtimeSessionRegistry realtimeSessionRegistry;
    private final UserAuthStateService userAuthStateService;
    private final WorkspaceAccessGuard workspaceAccessGuard;
    private final OrganizationMemberRepository organizationMemberRepository;
    private final RateLimiterService rateLimiterService;

    public TeamService(
        TeamRepository teamRepository,
        TeamMemberRepository teamMemberRepository,
        WorkspaceRepository workspaceRepository,
        ChallengeRepository challengeRepository,
        ChallengeService challengeService,
        ChallengeApplicationRepository applicationRepository,
        InvitationRepository invitationRepository,
        UserRepository userRepository,
        UserProfileRepository profileRepository,
        NotificationService notificationService,
        AuditService auditService,
        EvaluatorAssignmentRepository evaluatorAssignmentRepository,
        RealtimeSessionRegistry realtimeSessionRegistry,
        UserAuthStateService userAuthStateService,
        @Lazy WorkspaceAccessGuard workspaceAccessGuard,
        OrganizationMemberRepository organizationMemberRepository,
        RateLimiterService rateLimiterService
    ) {
        this.teamRepository = teamRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.workspaceRepository = workspaceRepository;
        this.challengeRepository = challengeRepository;
        this.challengeService = challengeService;
        this.applicationRepository = applicationRepository;
        this.invitationRepository = invitationRepository;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.evaluatorAssignmentRepository = evaluatorAssignmentRepository;
        this.realtimeSessionRegistry = realtimeSessionRegistry;
        this.userAuthStateService = userAuthStateService;
        this.workspaceAccessGuard = workspaceAccessGuard;
        this.organizationMemberRepository = organizationMemberRepository;
        this.rateLimiterService = rateLimiterService;
    }

    @Transactional
    public TeamResponse createTeam(UUID actorId, CreateTeamRequest req) {
        Challenge challenge = challengeRepository.findWithCategoryById(req.challengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));

        if (!"PUBLISHED".equals(challenge.getStatus())) {
            throw new BadRequestException("CHALLENGE_NOT_OPEN", "Teams can only be formed for published challenges.");
        }

        boolean isManager = isChallengeManager(challenge, actorId);
        boolean hasAcceptedApp = applicationRepository.findFirstByChallengeIdAndApplicantIdOrderByCreatedAtDesc(challenge.getId(), actorId)
            .map(a -> "ACCEPTED".equals(a.getStatus()))
            .orElse(false);

        if (!isManager && !hasAcceptedApp) {
            throw new ForbiddenActionException("You must have an accepted application or challenge manager access to create a team.");
        }

        ensureNotAlreadyInChallengeTeam(challenge.getId(), actorId);

        Team team = createTeamAndWorkspaceInternal(challenge, req.name().trim(), req.description(), actorId, req.responsibilities());
        return getTeam(team.getId(), actorId);
    }

    @Transactional
    public Team createTeamAndWorkspaceInternal(
        Challenge challenge,
        String teamName,
        String description,
        UUID leadUserId,
        String leadResponsibilities
    ) {
        Integer maxSize = "SOLO".equals(challenge.getParticipationMode()) ? 1 : challenge.getMaxTeamSize();
        UUID teamId = UUID.randomUUID();
        String inviteCode = generateInviteCode();
        Team team = new Team(
            teamId,
            challenge.getId(),
            teamName,
            description != null ? description.trim() : null,
            leadUserId,
            maxSize,
            inviteCode
        );
        teamRepository.save(team);

        teamMemberRepository.save(new TeamMember(
            UUID.randomUUID(),
            teamId,
            leadUserId,
            "TEAM_LEAD",
            leadResponsibilities != null ? leadResponsibilities.trim() : "Team Lead & Delivery Coordination"
        ));

        Workspace workspace = new Workspace(
            UUID.randomUUID(),
            challenge.getId(),
            teamId,
            teamName + " Workspace"
        );
        workspaceRepository.save(workspace);

        auditService.record("TEAM_WORKSPACE_CREATED", "WORKSPACE", workspace.getId(),
            Map.of("teamId", teamId.toString(), "challengeId", challenge.getId().toString()));
        return team;
    }

    @Transactional
    public void addMemberToTeamInternal(Team team, UUID userId, String role, String responsibilities) {
        if (teamMemberRepository.findByTeamIdAndUserIdAndStatus(team.getId(), userId, "ACTIVE").isPresent()) {
            return;
        }
        enforceCapacity(team);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team.getId(), userId, role, responsibilities));
    }

    @Transactional(readOnly = true)
    public TeamResponse getTeam(UUID teamId, UUID viewerId) {
        Team team = teamRepository.findById(teamId)
            .orElseThrow(() -> new ResourceNotFoundException("Team not found."));
        Challenge challenge = challengeRepository.findById(team.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));

        boolean isMember = teamMemberRepository.findByTeamIdAndUserIdAndStatus(teamId, viewerId, "ACTIVE").isPresent();
        boolean isManager = isChallengeManager(challenge, viewerId);
        Workspace ws = workspaceRepository.findByTeamId(teamId).orElse(null);
        boolean isEvaluator = !isMember && !isManager && (
            (ws != null && evaluatorAssignmentRepository
                .findByChallengeIdAndWorkspaceIdAndEvaluatorId(challenge.getId(), ws.getId(), viewerId).isPresent())
            || evaluatorAssignmentRepository
                .findByChallengeIdAndWorkspaceIdAndEvaluatorId(challenge.getId(), null, viewerId).isPresent()
        );

        if (!isMember && !isManager && !isEvaluator) {
            throw new ForbiddenActionException("You do not have permission to view this team.");
        }
        boolean maskBlind = isEvaluator && !isMember && !isManager && challenge.isBlindEvaluation();
        return mapToResponse(team, challenge, isMember || isManager, maskBlind);
    }

    @Transactional(readOnly = true)
    public TeamResponse getTeamForWorkspaceViewer(UUID teamId, UUID viewerId, boolean isEvaluator, boolean maskBlind) {
        Team team = teamRepository.findById(teamId)
            .orElseThrow(() -> new ResourceNotFoundException("Team not found."));
        Challenge challenge = challengeRepository.findById(team.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        boolean isMember = teamMemberRepository.findByTeamIdAndUserIdAndStatus(teamId, viewerId, "ACTIVE").isPresent();
        boolean isManager = isChallengeManager(challenge, viewerId);
        if (!isMember && !isManager && !isEvaluator) {
            throw new ForbiddenActionException("You do not have permission to view this team.");
        }
        return mapToResponse(team, challenge, isMember || isManager, maskBlind && !isMember && !isManager);
    }

    @Transactional(readOnly = true)
    public List<TeamResponse> listTeamsForChallenge(UUID challengeId, UUID viewerId) {
        Challenge challenge = challengeRepository.findById(challengeId)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        boolean isManager = isChallengeManager(challenge, viewerId);
        List<Team> allTeams = teamRepository.findByChallengeIdOrderByCreatedAtDesc(challengeId);
        if (allTeams.isEmpty()) {
            return List.of();
        }
        List<UUID> teamIds = allTeams.stream().map(t -> t.getId()).toList();
        Map<UUID, List<TeamMember>> membersByTeam = teamMemberRepository.findByTeamIdInOrderByJoinedAtAsc(teamIds)
            .stream().collect(Collectors.groupingBy(m -> m.getTeamId()));
        List<Team> visibleTeams = allTeams.stream()
            .filter(t -> isManager || membersByTeam.getOrDefault(t.getId(), List.of()).stream()
                .anyMatch(m -> "ACTIVE".equals(m.getStatus()) && viewerId.equals(m.getUserId())))
            .toList();
        if (visibleTeams.isEmpty()) {
            return List.of();
        }
        List<UUID> visibleIds = visibleTeams.stream().map(t -> t.getId()).toList();
        Map<UUID, Workspace> wsByTeam = workspaceRepository.findByTeamIdIn(visibleIds)
            .stream().collect(Collectors.toMap(w -> w.getTeamId(), Function.identity(), (a, _) -> a));
        List<UUID> userIds = visibleIds.stream()
            .flatMap(tid -> membersByTeam.getOrDefault(tid, List.of()).stream())
            .map(m -> m.getUserId())
            .distinct()
            .toList();
        Map<UUID, UserProfile> profiles = userIds.isEmpty() ? Map.of() :
            profileRepository.findByUserIdIn(userIds).stream()
                .collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));

        return visibleTeams.stream().map(t -> {
            Workspace ws = wsByTeam.get(t.getId());
            List<TeamMember> allHistory = membersByTeam.getOrDefault(t.getId(), List.of());
            List<TeamMemberResponse> active = allHistory.stream()
                .filter(m -> "ACTIVE".equals(m.getStatus()))
                .map(m -> toMemberDto(m, profiles.get(m.getUserId()), false))
                .toList();
            List<TeamMemberResponse> history = allHistory.stream()
                .map(m -> toMemberDto(m, profiles.get(m.getUserId()), false))
                .toList();
            return new TeamResponse(
                t.getId(), challenge.getId(), challenge.getTitle(),
                ws != null ? ws.getId() : null,
                t.getName(), t.getDescription(), t.getLeadUserId(),
                t.getStatus(), t.getMaxSize(), t.getInviteCode(),
                active, history, t.getCreatedAt()
            );
        }).toList();
    }

    @Transactional
    public TeamInvitationResponse inviteToTeam(UUID teamId, UUID actorId, TeamInvitationRequest req) {
        Team team = teamRepository.findById(teamId)
            .orElseThrow(() -> new ResourceNotFoundException("Team not found."));
        Challenge challenge = challengeRepository.findById(team.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));

        requireTeamLeadOrManager(team, challenge, actorId);
        enforceCapacity(team);

        if ("SOLO".equals(challenge.getParticipationMode())) {
            throw new BadRequestException("SOLO_CHALLENGE", "This challenge is solo-only and does not permit additional team members.");
        }

        String identifier = req.identifier().trim();
        Optional<User> targetUser = identifier.contains("@")
            ? userRepository.findByNormalizedEmail(identifier.toLowerCase(Locale.ROOT))
            : profileRepository.findByUsername(identifier.toLowerCase(Locale.ROOT))
                .flatMap(p -> userRepository.findById(p.getUserId()));

        User invitee = targetUser.orElseThrow(() ->
            new ResourceNotFoundException("No registered SYNERGIA user found for '" + identifier + "'."));

        if (teamMemberRepository.findByTeamIdAndUserIdAndStatus(teamId, invitee.getId(), "ACTIVE").isPresent()) {
            throw new ConflictException("ALREADY_MEMBER", "User is already an active member of this team.");
        }
        if (invitationRepository.existsByResourceTypeAndResourceIdAndInviteeEmailIgnoreCaseAndStatus(
            "TEAM", teamId, invitee.getNormalizedEmail(), "PENDING")) {
            throw new ConflictException("INVITATION_EXISTS", "A pending team invitation already exists for this user.");
        }

        String role = req.role() != null ? req.role() : "CONTRIBUTOR";
        if ("EVALUATOR".equals(role)) {
            throw new ForbiddenActionException("Evaluators must be assigned by the challenge publisher or administrator.");
        }
        String rawToken = TokenHashUtil.generateOpaqueToken(24);
        Invitation invitation = new Invitation(
            UUID.randomUUID(),
            "TEAM",
            teamId,
            actorId,
            invitee.getId(),
            invitee.getNormalizedEmail(),
            role,
            req.responsibilities(),
            TokenHashUtil.sha256Hex(rawToken),
            Instant.now().plus(Duration.ofDays(7))
        );
        invitationRepository.save(invitation);

        UserProfile inviterProfile = profileRepository.findById(actorId).orElse(null);
        String inviterName = inviterProfile != null ? inviterProfile.getDisplayName() : "Team Lead";

        notificationService.notifyUser(
            invitee.getId(),
            "INVITATIONS",
            "Team invitation: " + team.getName(),
            inviterName + " invited you to join team '" + team.getName() + "' as " + role + " for " + challenge.getTitle() + ".",
            "/workspaces?tab=invitations",
            Map.of("teamId", teamId.toString(), "invitationId", invitation.getId().toString())
        );
        auditService.record("TEAM_MEMBER_INVITED", "TEAM", teamId, Map.of("role", role));

        return new TeamInvitationResponse(
            invitation.getId(),
            teamId,
            team.getName(),
            challenge.getId(),
            challenge.getTitle(),
            role,
            req.responsibilities(),
            inviterName,
            invitation.getExpiresAt(),
            invitation.getCreatedAt()
        );
    }

    @Transactional
    public TeamResponse acceptInvitation(UUID teamId, UUID invitationId, UUID userId) {
        Invitation invitation = invitationRepository.findById(invitationId)
            .orElseThrow(() -> new ResourceNotFoundException("Invitation not found."));
        if (!"TEAM".equals(invitation.getResourceType()) || !invitation.getResourceId().equals(teamId)) {
            throw new BadRequestException("Invitation does not belong to this team.");
        }
        if (!"PENDING".equals(invitation.getStatus())) {
            throw new BadRequestException("Invitation is no longer pending.");
        }
        if (invitation.isExpired()) {
            throw new BadRequestException("Invitation has expired.");
        }

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        boolean matchesUser = invitation.getInviteeUserId() != null && invitation.getInviteeUserId().equals(userId);
        boolean matchesEmail = invitation.getInviteeEmail() != null && invitation.getInviteeEmail().equalsIgnoreCase(user.getNormalizedEmail());
        if (!matchesUser && !matchesEmail) {
            throw new ForbiddenActionException("This invitation is for a different account.");
        }

        Team team = teamRepository.findById(teamId)
            .orElseThrow(() -> new ResourceNotFoundException("Team not found."));
        ensureNotAlreadyInChallengeTeam(team.getChallengeId(), userId);
        enforceCapacity(team);

        addMemberToTeamInternal(team, userId, invitation.getIntendedRole(), invitation.getResponsibilities());
        invitation.accept();
        invitationRepository.save(invitation);

        auditService.record("TEAM_INVITATION_ACCEPTED", "TEAM", teamId, Map.of("userId", userId.toString()));
        return getTeam(teamId, userId);
    }

    @Transactional
    public TeamResponse joinByInviteCode(String inviteCode, UUID userId) {
        if (rateLimiterService != null) {
            rateLimiterService.checkLimit("team-join-code", userId.toString(), 10, Duration.ofMinutes(15));
        }
        String normalizedCode = inviteCode != null ? inviteCode.trim().toUpperCase(Locale.ROOT) : "";
        if (normalizedCode.isBlank()) {
            throw new BadRequestException("Team invite code is required.");
        }
        Team team = teamRepository.findByInviteCode(normalizedCode)
            .orElseThrow(() -> new ResourceNotFoundException("Invalid team invite code."));
        Challenge challenge = challengeRepository.findById(team.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        if (!"PUBLISHED".equals(challenge.getStatus())) {
            throw new BadRequestException("Challenge is not currently open for joining.");
        }
        if ("SOLO".equals(challenge.getParticipationMode())) {
            throw new BadRequestException("Solo challenges do not support joining teams.");
        }
        if ("ORGANIZATION".equals(challenge.getVisibility())) {
            boolean orgMember = challenge.getOrganizationId() != null
                && organizationMemberRepository.findByOrganizationIdAndUserIdAndStatus(
                    challenge.getOrganizationId(), userId, "ACTIVE"
                ).isPresent();
            if (!orgMember && !isChallengeManager(challenge, userId)) {
                throw new ForbiddenActionException("Only active members of the sponsoring organization can join teams for this challenge.");
            }
        } else if ("INVITE_ONLY".equals(challenge.getVisibility()) && !isChallengeManager(challenge, userId)) {
            boolean hasTeamInvite = invitationRepository.findByInviteeUserIdAndStatusOrderByCreatedAtDesc(userId, "PENDING")
                .stream()
                .anyMatch(inv -> "TEAM".equals(inv.getResourceType()) && team.getId().equals(inv.getResourceId()) && !inv.isExpired());
            if (!hasTeamInvite) {
                throw new ForbiddenActionException("This invite-only challenge requires a direct invitation.");
            }
        }
        var latestApp = applicationRepository.findFirstByChallengeIdAndApplicantIdOrderByCreatedAtDesc(challenge.getId(), userId);
        if (latestApp.isPresent() && "REJECTED".equals(latestApp.get().getStatus())) {
            throw new ForbiddenActionException("Applicants with a rejected application cannot join a team via invite code.");
        }
        ensureNotAlreadyInChallengeTeam(challenge.getId(), userId);
        enforceCapacity(team);
        addMemberToTeamInternal(team, userId, "CONTRIBUTOR", "Team Contributor");
        auditService.record("TEAM_JOINED_BY_CODE", "TEAM", team.getId(), Map.of("userId", userId.toString()));
        return getTeam(team.getId(), userId);
    }

    private void ensureNotAlreadyInChallengeTeam(UUID challengeId, UUID userId) {
        List<UUID> challengeTeamIds = teamRepository.findByChallengeIdOrderByCreatedAtDesc(challengeId)
            .stream().map(t -> t.getId()).toList();
        if (challengeTeamIds.isEmpty()) {
            return;
        }
        boolean alreadyMember = teamMemberRepository.findByTeamIdInAndStatus(challengeTeamIds, "ACTIVE")
            .stream().anyMatch(m -> userId.equals(m.getUserId()));
        if (alreadyMember) {
            throw new ConflictException("ALREADY_IN_CHALLENGE_TEAM", "You are already on an active team for this challenge.");
        }
    }

    private String generateInviteCode() {
        StringBuilder sb = new StringBuilder("SYN-");
        for (int i = 0; i < 12; i++) {
            sb.append(INVITE_ALPHABET.charAt(INVITE_RANDOM.nextInt(INVITE_ALPHABET.length())));
        }
        return sb.toString();
    }

    @Transactional
    public TeamMemberResponse updateMember(UUID teamId, UUID targetUserId, UUID actorId, UpdateTeamMemberRequest req) {
        Team team = teamRepository.findById(teamId)
            .orElseThrow(() -> new ResourceNotFoundException("Team not found."));
        Challenge challenge = challengeRepository.findById(team.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));

        boolean isManager = isChallengeManager(challenge, actorId);
        boolean isLead = teamMemberRepository.findByTeamIdAndUserIdAndStatus(teamId, actorId, "ACTIVE")
            .map(m -> "TEAM_LEAD".equals(m.getRole()))
            .orElse(false);

        if (!isManager && !isLead) {
            throw new ForbiddenActionException("Only a team lead or challenge manager can update team member roles.");
        }

        TeamMember target = teamMemberRepository.findByTeamIdAndUserIdAndStatus(teamId, targetUserId, "ACTIVE")
            .orElseThrow(() -> new ResourceNotFoundException("Active team member not found."));

        if (req.role() != null) {
            if ("EVALUATOR".equals(req.role())) {
                throw new ForbiddenActionException("Evaluators must be assigned by the challenge publisher or administrator.");
            }
            if (actorId.equals(targetUserId) && "TEAM_LEAD".equals(req.role()) && !"TEAM_LEAD".equals(target.getRole())) {
                throw new ForbiddenActionException("You cannot promote yourself to TEAM_LEAD.");
            }
            target.setRole(req.role());
            if ("TEAM_LEAD".equals(req.role())) {
                team.setLeadUserId(targetUserId);
                teamRepository.save(team);
            }
        }
        if (req.responsibilities() != null) {
            target.setResponsibilities(req.responsibilities().trim());
        }
        teamMemberRepository.save(target);
        if (realtimeSessionRegistry != null && realtimeSessionRegistry.activeSessionCount(targetUserId) > 0) {
            SynergiaUserPrincipal targetPrincipal = userAuthStateService.findCurrentState(targetUserId)
                .map(s -> new SynergiaUserPrincipal(s.userId(), s.email(), s.platformRole()))
                .orElse(new SynergiaUserPrincipal(targetUserId, "", "USER"));
            realtimeSessionRegistry.revalidateUserWorkspaces(
                targetUserId,
                wsId -> workspaceAccessGuard.hasReadAccess(wsId, targetPrincipal),
                "Team membership updated."
            );
        }

        auditService.record("TEAM_MEMBER_UPDATED", "TEAM", teamId,
            Map.of("targetUserId", targetUserId.toString(), "role", target.getRole()));
        UserProfile p = profileRepository.findById(targetUserId).orElse(null);
        return toMemberDto(target, p);
    }

    @Transactional(readOnly = true)
    public List<TeamInvitationResponse> listPendingTeamInvitations(UUID userId) {
        userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        List<Invitation> validInvs = invitationRepository.findByInviteeUserIdAndStatusOrderByCreatedAtDesc(userId, "PENDING")
            .stream()
            .filter(i -> !i.isExpired() && "TEAM".equals(i.getResourceType()))
            .toList();
        if (validInvs.isEmpty()) {
            return List.of();
        }
        List<UUID> teamIds = validInvs.stream().map(i -> i.getResourceId()).distinct().toList();
        Map<UUID, Team> teamsById = teamRepository.findByIdIn(teamIds).stream()
            .collect(Collectors.toMap(t -> t.getId(), Function.identity()));
        List<UUID> challengeIds = teamsById.values().stream().map(t -> t.getChallengeId()).distinct().toList();
        Map<UUID, Challenge> challengesById = challengeIds.isEmpty() ? Map.of() :
            challengeRepository.findByIdIn(challengeIds).stream()
                .collect(Collectors.toMap(c -> c.getId(), Function.identity()));
        List<UUID> inviterIds = validInvs.stream().map(i -> i.getInviterId()).distinct().toList();
        Map<UUID, UserProfile> invitersById = inviterIds.isEmpty() ? Map.of() :
            profileRepository.findByUserIdIn(inviterIds).stream()
                .collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));

        return validInvs.stream()
            .map(i -> {
                Team t = teamsById.get(i.getResourceId());
                Challenge c = t != null ? challengesById.get(t.getChallengeId()) : null;
                UserProfile inviter = invitersById.get(i.getInviterId());
                return new TeamInvitationResponse(
                    i.getId(),
                    i.getResourceId(),
                    t != null ? t.getName() : "Team",
                    c != null ? c.getId() : null,
                    c != null ? c.getTitle() : "Challenge",
                    i.getIntendedRole(),
                    i.getResponsibilities(),
                    inviter != null ? inviter.getDisplayName() : "Team Lead",
                    i.getExpiresAt(),
                    i.getCreatedAt()
                );
            })
            .toList();
    }

    private void requireTeamLeadOrManager(Team team, Challenge challenge, UUID actorId) {
        boolean isManager = isChallengeManager(challenge, actorId);
        boolean isLead = teamMemberRepository.findByTeamIdAndUserIdAndStatus(team.getId(), actorId, "ACTIVE")
            .map(m -> "TEAM_LEAD".equals(m.getRole()))
            .orElse(false);
        if (!isManager && !isLead) {
            throw new ForbiddenActionException("Only a team lead or challenge manager can invite team members.");
        }
    }

    private boolean isChallengeManager(Challenge challenge, UUID userId) {
        try {
            challengeService.requireCanManage(challenge, userId);
            return true;
        } catch (ForbiddenActionException ex) {
            return false;
        }
    }

    private void enforceCapacity(Team team) {
        if (team.getMaxSize() != null) {
            long activeCount = teamMemberRepository.countByTeamIdAndStatus(team.getId(), "ACTIVE");
            if (activeCount >= team.getMaxSize()) {
                throw new ConflictException("TEAM_FULL", "Team has reached its maximum size of " + team.getMaxSize() + " members.");
            }
        }
    }

    private TeamResponse mapToResponse(Team team, Challenge challenge, boolean includeInviteCode) {
        return mapToResponse(team, challenge, includeInviteCode, false);
    }

    private TeamResponse mapToResponse(Team team, Challenge challenge, boolean includeInviteCode, boolean maskBlind) {
        Workspace ws = workspaceRepository.findByTeamId(team.getId()).orElse(null);
        List<TeamMember> allHistory = teamMemberRepository.findByTeamIdOrderByJoinedAtAsc(team.getId());
        Map<UUID, UserProfile> profiles = profileRepository.findByUserIdIn(
            allHistory.stream().map(m -> m.getUserId()).distinct().toList()
        ).stream().collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));

        List<TeamMemberResponse> active = allHistory.stream()
            .filter(m -> "ACTIVE".equals(m.getStatus()))
            .map(m -> toMemberDto(m, profiles.get(m.getUserId()), maskBlind))
            .toList();
        List<TeamMemberResponse> history = allHistory.stream()
            .map(m -> toMemberDto(m, profiles.get(m.getUserId()), maskBlind))
            .toList();

        return new TeamResponse(
            team.getId(),
            challenge.getId(),
            challenge.getTitle(),
            ws != null ? ws.getId() : null,
            maskBlind ? "Blind Evaluation Team" : team.getName(),
            team.getDescription(),
            maskBlind ? null : team.getLeadUserId(),
            team.getStatus(),
            team.getMaxSize(),
            includeInviteCode ? team.getInviteCode() : null,
            active,
            history,
            team.getCreatedAt()
        );
    }

    private TeamMemberResponse toMemberDto(TeamMember m, UserProfile p) {
        return toMemberDto(m, p, false);
    }

    private TeamMemberResponse toMemberDto(TeamMember m, UserProfile p, boolean maskBlind) {
        if (maskBlind) {
            return new TeamMemberResponse(
                m.getId(),
                null,
                "anonymous-contributor",
                "Blind Evaluation Contributor",
                null,
                m.getRole(),
                m.getResponsibilities(),
                m.getStatus(),
                m.getJoinedAt(),
                m.getLeftAt()
            );
        }
        return new TeamMemberResponse(
            m.getId(),
            m.getUserId(),
            p != null ? p.getUsername() : "builder",
            p != null ? p.getDisplayName() : "Builder",
            p != null ? p.getHeadline() : null,
            m.getRole(),
            m.getResponsibilities(),
            m.getStatus(),
            m.getJoinedAt(),
            m.getLeftAt()
        );
    }
}
