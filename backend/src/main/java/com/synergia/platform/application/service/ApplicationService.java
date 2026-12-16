package com.synergia.platform.application.service;

import com.synergia.platform.application.api.ApplicationDtos.*;
import com.synergia.platform.application.domain.ApplicationEvent;
import com.synergia.platform.application.domain.ChallengeApplication;
import com.synergia.platform.application.domain.ChallengeApplication.ApplicationLink;
import com.synergia.platform.application.repository.ApplicationEventRepository;
import com.synergia.platform.application.repository.ChallengeApplicationRepository;
import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.challenge.service.ChallengeService;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ConflictException;
import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.InvalidStateTransitionException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.RealtimeSessionRegistry;
import com.synergia.platform.common.pagination.PageResponse;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.validation.UrlValidator;
import com.synergia.platform.notification.service.NotificationService;
import com.synergia.platform.organization.repository.OrganizationMemberRepository;
import com.synergia.platform.team.domain.Team;
import com.synergia.platform.team.domain.TeamMember;
import com.synergia.platform.team.repository.TeamMemberRepository;
import com.synergia.platform.team.repository.TeamRepository;
import com.synergia.platform.team.service.TeamService;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.workspace.domain.Workspace;
import com.synergia.platform.workspace.repository.WorkspaceRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ApplicationService {

    private final ChallengeApplicationRepository applicationRepository;
    private final ApplicationEventRepository eventRepository;
    private final ChallengeRepository challengeRepository;
    private final ChallengeService challengeService;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final WorkspaceRepository workspaceRepository;
    private final TeamService teamService;
    private final UserProfileRepository profileRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final RealtimeSessionRegistry realtimeSessionRegistry;
    private final OrganizationMemberRepository organizationMemberRepository;

    public ApplicationService(
        ChallengeApplicationRepository applicationRepository,
        ApplicationEventRepository eventRepository,
        ChallengeRepository challengeRepository,
        ChallengeService challengeService,
        TeamRepository teamRepository,
        TeamMemberRepository teamMemberRepository,
        WorkspaceRepository workspaceRepository,
        TeamService teamService,
        UserProfileRepository profileRepository,
        NotificationService notificationService,
        AuditService auditService,
        RealtimeSessionRegistry realtimeSessionRegistry,
        OrganizationMemberRepository organizationMemberRepository
    ) {
        this.applicationRepository = applicationRepository;
        this.eventRepository = eventRepository;
        this.challengeRepository = challengeRepository;
        this.challengeService = challengeService;
        this.teamRepository = teamRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.workspaceRepository = workspaceRepository;
        this.teamService = teamService;
        this.profileRepository = profileRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.realtimeSessionRegistry = realtimeSessionRegistry;
        this.organizationMemberRepository = organizationMemberRepository;
    }

    @Transactional
    public ApplicationResponse submit(UUID challengeId, UUID applicantId, SubmitApplicationRequest req) {
        Challenge challenge = challengeRepository.findById(challengeId)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));

        if (!"PUBLISHED".equals(challenge.getStatus())) {
            throw new BadRequestException("CHALLENGE_NOT_PUBLISHED", "Applications are only accepted for published challenges.");
        }
        if ("ORGANIZATION".equals(challenge.getVisibility())) {
            boolean orgMember = challenge.getOrganizationId() != null
                && organizationMemberRepository.findByOrganizationIdAndUserIdAndStatus(
                    challenge.getOrganizationId(), applicantId, "ACTIVE"
                ).isPresent();
            if (!orgMember) {
                throw new ForbiddenActionException("This challenge is restricted to active members of the sponsoring organization.");
            }
        } else if ("INVITE_ONLY".equals(challenge.getVisibility())) {
            boolean orgMember = challenge.getOrganizationId() != null
                && organizationMemberRepository.findByOrganizationIdAndUserIdAndStatus(
                    challenge.getOrganizationId(), applicantId, "ACTIVE"
                ).isPresent();
            if (!orgMember && !challenge.getCreatedBy().equals(applicantId)) {
                throw new ForbiddenActionException("This challenge is invite-only and does not accept unsolicited applications.");
            }
        }
        Instant now = Instant.now();
        if (challenge.getApplicationOpensAt() != null && now.isBefore(challenge.getApplicationOpensAt())) {
            throw new BadRequestException("APPLICATIONS_NOT_OPEN", "Applications for this challenge have not opened yet.");
        }
        if (challenge.getApplicationClosesAt() != null && now.isAfter(challenge.getApplicationClosesAt())) {
            throw new BadRequestException("APPLICATIONS_CLOSED", "The application window for this challenge has closed.");
        }

        if (applicationRepository.existsActiveApplication(challengeId, applicantId)) {
            throw new ConflictException("DUPLICATE_APPLICATION", "You already have an active application for this challenge.");
        }

        var prevOpt = applicationRepository.findFirstByChallengeIdAndApplicantIdOrderByCreatedAtDesc(challengeId, applicantId);
        if (prevOpt.isPresent() && "REJECTED".equals(prevOpt.get().getStatus()) && !challenge.isAllowResubmission()) {
            throw new ConflictException("RESUBMISSION_NOT_ALLOWED", "This challenge does not allow resubmission after rejection.");
        }

        if (req.preferredTeamId() != null) {
            Team team = teamRepository.findById(req.preferredTeamId())
                .orElseThrow(() -> new ResourceNotFoundException("Preferred team not found."));
            if (!team.getChallengeId().equals(challengeId)) {
                throw new BadRequestException("Team does not belong to this challenge.");
            }
        }

        List<ApplicationLink> links = req.portfolioLinks() == null ? List.of() : req.portfolioLinks().stream()
            .map(l -> new ApplicationLink(l.label().trim(), UrlValidator.requireSafeHttpUrl(l.url(), "Portfolio link")))
            .toList();

        ChallengeApplication app = new ChallengeApplication(
            UUID.randomUUID(),
            challengeId,
            applicantId,
            req.motivation().trim(),
            trimOrNull(req.relevantExperience()),
            trimOrNull(req.proposedContribution()),
            trimOrNull(req.availabilityNote()),
            links,
            req.preferredTeamId(),
            "SUBMITTED"
        );
        applicationRepository.save(app);

        challenge.incrementPopularity(1);
        challengeRepository.save(challenge);

        recordEvent(app.getId(), applicantId, "APPLICATION_SUBMITTED", null, "SUBMITTED", null);

        UserProfile applicantProfile = profileRepository.findById(applicantId).orElse(null);
        String applicantName = applicantProfile != null ? applicantProfile.getDisplayName() : "A builder";

        notificationService.notifyUser(
            challenge.getCreatedBy(),
            "APPLICATIONS",
            "New challenge application: " + challenge.getTitle(),
            applicantName + " submitted an application to " + challenge.getTitle() + ".",
            challenge.getOrganizationId() != null
                ? "/challenges/" + challenge.getSlug()
                : "/challenges/" + challenge.getSlug(),
            Map.of("challengeId", challengeId.toString(), "applicationId", app.getId().toString())
        );

        auditService.record("APPLICATION_SUBMITTED", "APPLICATION", app.getId(), Map.of("challengeId", challengeId.toString()));
        return toDto(app, challenge);
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> listMine(UUID applicantId) {
        List<ChallengeApplication> apps = applicationRepository.findByApplicantIdOrderByCreatedAtDesc(applicantId);
        if (apps.isEmpty()) return List.of();
        Map<UUID, Challenge> challenges = challengeRepository.findByIdIn(
            apps.stream().map(a -> a.getChallengeId()).distinct().toList()
        ).stream().collect(Collectors.toMap(c -> c.getId(), Function.identity()));
        List<ChallengeApplication> validApps = apps.stream()
            .filter(a -> challenges.containsKey(a.getChallengeId()))
            .toList();
        return mapApplicationsToDtos(validApps, challenges);
    }

    @Transactional(readOnly = true)
    public PageResponse<ApplicationResponse> listForChallenge(UUID challengeId, SynergiaUserPrincipal actor, int page, int size) {
        Challenge challenge = challengeRepository.findById(challengeId)
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        if (!actor.isModeratorOrAdmin()) {
            challengeService.requireCanManage(challenge, actor.userId());
        }
        Page<ChallengeApplication> apps = applicationRepository.findByChallengeIdOrderByCreatedAtDesc(
            challengeId, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50))
        );
        List<ApplicationResponse> mapped = mapApplicationsToDtos(apps.getContent(), Map.of(challenge.getId(), challenge));
        Map<UUID, ApplicationResponse> byId = mapped.stream()
            .collect(Collectors.toMap(r -> r.id(), Function.identity()));
        return PageResponse.from(apps.map(a -> byId.get(a.getId())));
    }

    @Transactional(readOnly = true)
    public ApplicationResponse getById(UUID applicationId, SynergiaUserPrincipal viewer) {
        ChallengeApplication app = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Application not found."));
        Challenge challenge = challengeRepository.findById(app.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        boolean isApplicant = app.getApplicantId().equals(viewer.userId());
        boolean isManager = challengeService.canUserManage(challenge, viewer);
        if (!isApplicant && !isManager) {
            throw new ForbiddenActionException("You do not have permission to view this application.");
        }
        return toDto(app, challenge);
    }

    @Transactional
    public ApplicationResponse shortlist(UUID applicationId, SynergiaUserPrincipal actor, ReviewDecisionRequest req) {
        ChallengeApplication app = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Application not found."));
        Challenge challenge = challengeRepository.findById(app.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        if (!actor.isModeratorOrAdmin()) {
            challengeService.requireCanManage(challenge, actor.userId());
        }
        if (!Set.of("SUBMITTED", "UNDER_REVIEW").contains(app.getStatus())) {
            throw new InvalidStateTransitionException("Application cannot be shortlisted from status " + app.getStatus());
        }
        String from = app.getStatus();
        app.setStatus("SHORTLISTED");
        app.setReviewerId(actor.userId());
        app.setReviewNote(req != null ? trimOrNull(req.note()) : null);
        app.setReviewedAt(Instant.now());
        applicationRepository.save(app);

        recordEvent(applicationId, actor.userId(), "APPLICATION_SHORTLISTED", from, "SHORTLISTED", app.getReviewNote());
        notificationService.notifyUser(
            app.getApplicantId(),
            "APPLICATIONS",
            "Application shortlisted: " + challenge.getTitle(),
            "Your application for '" + challenge.getTitle() + "' has been shortlisted.",
            "/applications",
            Map.of("applicationId", applicationId.toString())
        );
        auditService.record("APPLICATION_SHORTLISTED", "APPLICATION", applicationId, Map.of());
        return toDto(app, challenge);
    }

    @Transactional
    public ApplicationResponse requestClarification(UUID applicationId, SynergiaUserPrincipal actor, ClarificationRequest req) {
        ChallengeApplication app = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Application not found."));
        Challenge challenge = challengeRepository.findById(app.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        if (!actor.isModeratorOrAdmin()) {
            challengeService.requireCanManage(challenge, actor.userId());
        }
        if (!Set.of("SUBMITTED", "UNDER_REVIEW", "SHORTLISTED").contains(app.getStatus())) {
            throw new InvalidStateTransitionException("Clarification cannot be requested from status " + app.getStatus());
        }
        String from = app.getStatus();
        String nextStatus = "SHORTLISTED".equals(from) ? "SHORTLISTED" : "UNDER_REVIEW";
        app.setStatus(nextStatus);
        app.setClarificationPrompt(req.prompt().trim());
        app.setReviewerId(actor.userId());
        app.setReviewedAt(Instant.now());
        applicationRepository.save(app);

        recordEvent(applicationId, actor.userId(), "CLARIFICATION_REQUESTED", from, nextStatus, req.prompt().trim());
        notificationService.notifyUser(
            app.getApplicantId(),
            "APPLICATIONS",
            "Clarification requested: " + challenge.getTitle(),
            "The challenge manager asked: " + req.prompt().trim(),
            "/applications",
            Map.of("applicationId", applicationId.toString())
        );
        auditService.record("APPLICATION_CLARIFICATION_REQUESTED", "APPLICATION", applicationId, Map.of());
        return toDto(app, challenge);
    }

    @Transactional
    public ApplicationResponse respondClarification(UUID applicationId, UUID applicantId, ClarificationResponseRequest req) {
        ChallengeApplication app = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Application not found."));
        if (!app.getApplicantId().equals(applicantId)) {
            throw new ForbiddenActionException("Only the applicant can reply to a clarification request.");
        }
        if (!Set.of("SUBMITTED", "UNDER_REVIEW", "SHORTLISTED").contains(app.getStatus())) {
            throw new InvalidStateTransitionException("Cannot respond to clarification in status " + app.getStatus());
        }
        Challenge challenge = challengeRepository.findById(app.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));

        app.setClarificationResponse(req.response().trim());
        applicationRepository.save(app);
        recordEvent(applicationId, applicantId, "CLARIFICATION_RESPONDED", app.getStatus(), app.getStatus(), req.response().trim());

        notificationService.notifyUser(
            challenge.getCreatedBy(),
            "APPLICATIONS",
            "Clarification response received: " + challenge.getTitle(),
            "Applicant replied to your clarification question on '" + challenge.getTitle() + "'.",
            "/challenges/" + challenge.getSlug(),
            Map.of("applicationId", applicationId.toString())
        );
        return toDto(app, challenge);
    }

    @Transactional
    public ApplicationResponse accept(UUID applicationId, SynergiaUserPrincipal actor, ReviewDecisionRequest req) {
        ChallengeApplication app = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Application not found."));
        Challenge challenge = challengeRepository.findById(app.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        if (!actor.isModeratorOrAdmin()) {
            challengeService.requireCanManage(challenge, actor.userId());
        }
        if (!Set.of("SUBMITTED", "UNDER_REVIEW", "SHORTLISTED").contains(app.getStatus())) {
            throw new InvalidStateTransitionException("Application cannot be accepted from status " + app.getStatus());
        }
        if (challenge.getMaxParticipants() != null) {
            long acceptedCount = applicationRepository.countByChallengeIdAndStatus(challenge.getId(), "ACCEPTED");
            if (acceptedCount >= challenge.getMaxParticipants()) {
                throw new ConflictException(
                    "CHALLENGE_FULL",
                    "Challenge has reached its maximum capacity of " + challenge.getMaxParticipants() + " accepted participants."
                );
            }
        }

        String from = app.getStatus();
        app.setStatus("ACCEPTED");
        app.setReviewerId(actor.userId());
        app.setReviewNote(req != null ? trimOrNull(req.note()) : null);
        app.setReviewedAt(Instant.now());
        applicationRepository.save(app);

        UUID targetTeamId = (req != null && req.targetTeamId() != null) ? req.targetTeamId() : app.getPreferredTeamId();
        Team assignedTeam;
        if (targetTeamId != null && !"SOLO".equals(challenge.getParticipationMode())) {
            assignedTeam = teamRepository.findById(targetTeamId)
                .orElseThrow(() -> new ResourceNotFoundException("Target team not found."));
            if (!assignedTeam.getChallengeId().equals(challenge.getId())) {
                throw new BadRequestException("Target team does not belong to this challenge.");
            }
            teamService.addMemberToTeamInternal(assignedTeam, app.getApplicantId(), "CONTRIBUTOR", "Accepted Challenge Contributor");
        } else {
            UserProfile applicantProfile = profileRepository.findById(app.getApplicantId()).orElse(null);
            String defaultTeamName = (req != null && req.createTeamName() != null && !req.createTeamName().isBlank())
                ? req.createTeamName().trim()
                : (applicantProfile != null ? applicantProfile.getDisplayName() + " Team" : "Solution Team");
            assignedTeam = teamService.createTeamAndWorkspaceInternal(
                challenge,
                defaultTeamName,
                "Challenge workspace provisioned upon application acceptance.",
                app.getApplicantId(),
                "Team Lead & Solution Builder"
            );
        }

        Workspace workspace = workspaceRepository.findByTeamId(assignedTeam.getId()).orElse(null);
        recordEvent(applicationId, actor.userId(), "APPLICATION_ACCEPTED", from, "ACCEPTED", app.getReviewNote());
        notificationService.notifyUser(
            app.getApplicantId(),
            "APPLICATIONS",
            "Application accepted: " + challenge.getTitle(),
            "Your application for '" + challenge.getTitle() + "' was accepted. Your team workspace '" + assignedTeam.getName() + "' is ready.",
            workspace != null ? "/workspaces/" + workspace.getId() : "/workspaces",
            Map.of(
                "applicationId", applicationId.toString(),
                "workspaceId", workspace != null ? workspace.getId().toString() : ""
            )
        );
        auditService.record("APPLICATION_ACCEPTED", "APPLICATION", applicationId,
            Map.of("teamId", assignedTeam.getId().toString(), "workspaceId", workspace != null ? workspace.getId().toString() : ""));
        return toDto(app, challenge);
    }

    @Transactional
    public ApplicationResponse reject(UUID applicationId, SynergiaUserPrincipal actor, ReviewDecisionRequest req) {
        ChallengeApplication app = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Application not found."));
        Challenge challenge = challengeRepository.findById(app.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));
        if (!actor.isModeratorOrAdmin()) {
            challengeService.requireCanManage(challenge, actor.userId());
        }
        if (!Set.of("SUBMITTED", "UNDER_REVIEW", "SHORTLISTED").contains(app.getStatus())) {
            throw new InvalidStateTransitionException("Application cannot be rejected from status " + app.getStatus());
        }
        String from = app.getStatus();
        app.setStatus("REJECTED");
        app.setReviewerId(actor.userId());
        app.setReviewNote(req != null ? trimOrNull(req.note()) : null);
        app.setReviewedAt(Instant.now());
        applicationRepository.save(app);

        recordEvent(applicationId, actor.userId(), "APPLICATION_REJECTED", from, "REJECTED", app.getReviewNote());
        notificationService.notifyUser(
            app.getApplicantId(),
            "APPLICATIONS",
            "Application update: " + challenge.getTitle(),
            "Your application for '" + challenge.getTitle() + "' was not selected."
                + (app.getReviewNote() != null ? " Feedback: " + app.getReviewNote() : ""),
            "/applications",
            Map.of("applicationId", applicationId.toString())
        );
        auditService.record("APPLICATION_REJECTED", "APPLICATION", applicationId, Map.of());
        return toDto(app, challenge);
    }

    @Transactional
    public ApplicationResponse withdraw(UUID applicationId, UUID applicantId) {
        ChallengeApplication app = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Application not found."));
        if (!app.getApplicantId().equals(applicantId)) {
            throw new ForbiddenActionException("Only the applicant can withdraw an application.");
        }
        if (Set.of("WITHDRAWN", "REJECTED").contains(app.getStatus())) {
            throw new InvalidStateTransitionException("Application is already " + app.getStatus());
        }
        Challenge challenge = challengeRepository.findById(app.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));

        String from = app.getStatus();
        app.setStatus("WITHDRAWN");
        applicationRepository.save(app);

        if ("ACCEPTED".equals(from)) {
            for (Team team : teamRepository.findByChallengeIdOrderByCreatedAtDesc(challenge.getId())) {
                teamMemberRepository.findByTeamIdAndUserIdAndStatus(team.getId(), applicantId, "ACTIVE")
                    .ifPresent(tm -> {
                        tm.markLeft("LEFT");
                        teamMemberRepository.save(tm);
                        workspaceRepository.findByTeamId(team.getId()).ifPresent(ws ->
                            realtimeSessionRegistry.disconnectUserFromWorkspace(
                                applicantId, ws.getId(), "Withdrew from challenge team."
                            )
                        );
                    });
            }
        }

        recordEvent(applicationId, applicantId, "APPLICATION_WITHDRAWN", from, "WITHDRAWN", null);
        auditService.record("APPLICATION_WITHDRAWN", "APPLICATION", applicationId, Map.of("fromStatus", from));
        return toDto(app, challenge);
    }

    private void recordEvent(UUID appId, UUID actorId, String eventType, String from, String to, String note) {
        eventRepository.save(new ApplicationEvent(UUID.randomUUID(), appId, actorId, eventType, from, to, note));
    }

    private ApplicationResponse toDto(ChallengeApplication app, Challenge challenge) {
        return mapApplicationsToDtos(List.of(app), Map.of(challenge.getId(), challenge)).getFirst();
    }

    private List<ApplicationResponse> mapApplicationsToDtos(
        List<ChallengeApplication> apps,
        Map<UUID, Challenge> challengesById
    ) {
        if (apps.isEmpty()) {
            return List.of();
        }
        List<UUID> appIds = apps.stream().map(a -> a.getId()).toList();
        List<ApplicationEvent> allEvents = eventRepository.findByApplicationIdInOrderByCreatedAtAsc(appIds);
        Map<UUID, List<ApplicationEvent>> eventsByApp = allEvents.stream()
            .collect(Collectors.groupingBy(e -> e.getApplicationId()));

        Set<UUID> profileIds = new HashSet<>();
        apps.forEach(a -> profileIds.add(a.getApplicantId()));
        allEvents.forEach(e -> profileIds.add(e.getActorId()));
        Map<UUID, UserProfile> profilesById = profileIds.isEmpty() ? Map.of() :
            profileRepository.findByUserIdIn(profileIds).stream()
                .collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));

        List<UUID> acceptedChallengeIds = apps.stream()
            .filter(a -> "ACCEPTED".equals(a.getStatus()))
            .map(a -> a.getChallengeId())
            .distinct()
            .toList();

        Map<UUID, Map<UUID, UUID>> workspaceByChallengeAndUser = new HashMap<>();
        if (!acceptedChallengeIds.isEmpty()) {
            List<Team> teams = teamRepository.findByChallengeIdIn(acceptedChallengeIds);
            if (!teams.isEmpty()) {
                List<UUID> teamIds = teams.stream().map(t -> t.getId()).toList();
                Map<UUID, UUID> challengeByTeamId = teams.stream()
                    .collect(Collectors.toMap(t -> t.getId(), t -> t.getChallengeId()));
                Map<UUID, UUID> workspaceByTeamId = workspaceRepository.findByTeamIdIn(teamIds).stream()
                    .collect(Collectors.toMap(w -> w.getTeamId(), w -> w.getId()));
                for (TeamMember tm : teamMemberRepository.findByTeamIdInAndStatus(teamIds, "ACTIVE")) {
                    UUID chId = challengeByTeamId.get(tm.getTeamId());
                    UUID wsId = workspaceByTeamId.get(tm.getTeamId());
                    if (chId != null && wsId != null) {
                        workspaceByChallengeAndUser
                            .computeIfAbsent(chId, _ -> new HashMap<>())
                            .putIfAbsent(tm.getUserId(), wsId);
                    }
                }
            }
        }

        List<ApplicationResponse> out = new ArrayList<>(apps.size());
        for (ChallengeApplication app : apps) {
            Challenge challenge = challengesById.get(app.getChallengeId());
            UserProfile applicantProfile = profilesById.get(app.getApplicantId());
            List<ApplicationEvent> events = eventsByApp.getOrDefault(app.getId(), List.of());

            UUID assignedWorkspaceId = "ACCEPTED".equals(app.getStatus())
                ? workspaceByChallengeAndUser.getOrDefault(app.getChallengeId(), Map.of()).get(app.getApplicantId())
                : null;

            List<ApplicationEventDto> eventDtos = events.stream().map(e -> {
                UserProfile p = profilesById.get(e.getActorId());
                return new ApplicationEventDto(
                    e.getId(),
                    e.getActorId(),
                    p != null ? p.getDisplayName() : "User",
                    e.getEventType(),
                    e.getFromStatus(),
                    e.getToStatus(),
                    e.getNote(),
                    e.getCreatedAt()
                );
            }).toList();

            out.add(new ApplicationResponse(
                app.getId(),
                app.getChallengeId(),
                challenge != null ? challenge.getSlug() : "",
                challenge != null ? challenge.getTitle() : "Challenge",
                app.getApplicantId(),
                applicantProfile != null ? applicantProfile.getUsername() : "builder",
                applicantProfile != null ? applicantProfile.getDisplayName() : "Builder",
                applicantProfile != null ? applicantProfile.getHeadline() : null,
                app.getMotivation(),
                app.getRelevantExperience(),
                app.getProposedContribution(),
                app.getAvailabilityNote(),
                app.getPortfolioLinks(),
                app.getPreferredTeamId(),
                app.getStatus(),
                app.getClarificationPrompt(),
                app.getClarificationResponse(),
                app.getReviewNote(),
                app.getReviewedAt(),
                assignedWorkspaceId,
                app.getVersion(),
                app.getCreatedAt(),
                app.getUpdatedAt(),
                eventDtos
            ));
        }
        return out;
    }

    private String trimOrNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
