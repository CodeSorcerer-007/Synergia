package com.synergia.platform.organization.service;

import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ConflictException;
import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.security.TokenHashUtil;
import com.synergia.platform.common.security.RealtimeSessionRegistry;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.security.UserAuthStateService;
import com.synergia.platform.common.validation.UrlValidator;
import com.synergia.platform.workspace.service.WorkspaceAccessGuard;
import com.synergia.platform.notification.service.NotificationService;
import com.synergia.platform.organization.api.OrganizationDtos.*;
import com.synergia.platform.organization.domain.Invitation;
import com.synergia.platform.organization.domain.Organization;
import com.synergia.platform.organization.domain.OrganizationMember;
import com.synergia.platform.organization.repository.InvitationRepository;
import com.synergia.platform.organization.repository.OrganizationMemberRepository;
import com.synergia.platform.organization.repository.OrganizationRepository;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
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
public class OrganizationService {

    private final OrganizationRepository organizationRepository;
    private final OrganizationMemberRepository memberRepository;
    private final InvitationRepository invitationRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final RealtimeSessionRegistry realtimeSessionRegistry;
    private final UserAuthStateService userAuthStateService;
    private final WorkspaceAccessGuard workspaceAccessGuard;

    public OrganizationService(
        OrganizationRepository organizationRepository,
        OrganizationMemberRepository memberRepository,
        InvitationRepository invitationRepository,
        UserRepository userRepository,
        UserProfileRepository profileRepository,
        NotificationService notificationService,
        AuditService auditService,
        RealtimeSessionRegistry realtimeSessionRegistry,
        UserAuthStateService userAuthStateService,
        @Lazy WorkspaceAccessGuard workspaceAccessGuard
    ) {
        this.organizationRepository = organizationRepository;
        this.memberRepository = memberRepository;
        this.invitationRepository = invitationRepository;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.realtimeSessionRegistry = realtimeSessionRegistry;
        this.userAuthStateService = userAuthStateService;
        this.workspaceAccessGuard = workspaceAccessGuard;
    }

    @Transactional
    public OrganizationSummaryResponse create(UUID userId, CreateOrganizationRequest req) {
        String slug = (req.slug() != null && !req.slug().isBlank())
            ? req.slug().trim().toLowerCase(Locale.ROOT)
            : generateUniqueSlug(req.name());

        if (organizationRepository.existsBySlug(slug)) {
            throw new ConflictException("SLUG_TAKEN", "An organization with slug '" + slug + "' already exists.");
        }

        UUID orgId = UUID.randomUUID();
        Organization org = new Organization(
            orgId,
            req.name().trim(),
            slug,
            req.description() != null ? req.description().trim() : null,
            req.orgType(),
            UrlValidator.requireSafeHttpUrl(req.website(), "Website"),
            UrlValidator.requireSafeHttpUrl(req.logoUrl(), "Logo URL"),
            req.visibility(),
            userId
        );
        organizationRepository.save(org);

        OrganizationMember owner = new OrganizationMember(UUID.randomUUID(), orgId, userId, "OWNER");
        memberRepository.save(owner);

        auditService.record("ORGANIZATION_CREATED", "ORGANIZATION", orgId, Map.of("slug", slug));
        return toSummary(org, "OWNER", 1L);
    }

    @Transactional(readOnly = true)
    public OrganizationSummaryResponse getBySlug(String slug, Optional<SynergiaUserPrincipal> viewer) {
        Organization org = organizationRepository.findBySlug(slug)
            .orElseThrow(() -> new ResourceNotFoundException("Organization not found."));
        String myRole = resolveViewerRole(org.getId(), viewer);
        enforceOrgVisibility(org, myRole, viewer);
        long count = memberRepository.findByOrganizationIdAndStatusOrderByJoinedAtAsc(org.getId(), "ACTIVE").size();
        return toSummary(org, myRole, count);
    }

    @Transactional(readOnly = true)
    public List<MyOrganizationsItem> listMyOrganizations(UUID userId) {
        List<OrganizationMember> memberships = memberRepository.findByUserIdAndStatusOrderByJoinedAtDesc(userId, "ACTIVE");
        if (memberships.isEmpty()) {
            return List.of();
        }
        Map<UUID, Organization> orgMap = organizationRepository.findByIdIn(
            memberships.stream().map(m -> m.getOrganizationId()).toList()
        ).stream().collect(Collectors.toMap(o -> o.getId(), Function.identity()));

        return memberships.stream()
            .filter(m -> orgMap.containsKey(m.getOrganizationId()))
            .map(m -> {
                Organization org = orgMap.get(m.getOrganizationId());
                return new MyOrganizationsItem(
                    org.getId(),
                    org.getName(),
                    org.getSlug(),
                    org.getOrgType(),
                    m.getRole(),
                    org.getVerificationStatus()
                );
            })
            .toList();
    }

    @Transactional
    public OrganizationSummaryResponse update(UUID orgId, UUID actorId, UpdateOrganizationRequest req) {
        Organization org = organizationRepository.findById(orgId)
            .orElseThrow(() -> new ResourceNotFoundException("Organization not found."));
        OrganizationMember actor = requireOrgRole(orgId, actorId, "OWNER", "ADMIN");

        if (req.name() != null && !req.name().isBlank()) {
            org.setName(req.name().trim());
        }
        if (req.description() != null) {
            org.setDescription(req.description().trim());
        }
        if (req.orgType() != null) {
            org.setOrgType(req.orgType());
        }
        if (req.website() != null) {
            org.setWebsite(UrlValidator.requireSafeHttpUrl(req.website(), "Website"));
        }
        if (req.logoUrl() != null) {
            org.setLogoUrl(UrlValidator.requireSafeHttpUrl(req.logoUrl(), "Logo URL"));
        }
        if (req.visibility() != null) {
            org.setVisibility(req.visibility());
        }
        organizationRepository.save(org);
        auditService.record("ORGANIZATION_UPDATED", "ORGANIZATION", orgId, Map.of("slug", org.getSlug()));
        long count = memberRepository.findByOrganizationIdAndStatusOrderByJoinedAtAsc(orgId, "ACTIVE").size();
        return toSummary(org, actor.getRole(), count);
    }

    @Transactional(readOnly = true)
    public List<OrganizationMemberResponse> listMembers(UUID orgId, UUID actorId) {
        organizationRepository.findById(orgId)
            .orElseThrow(() -> new ResourceNotFoundException("Organization not found."));
        requireOrgMembership(orgId, actorId);

        List<OrganizationMember> members = memberRepository.findByOrganizationIdAndStatusOrderByJoinedAtAsc(orgId, "ACTIVE");
        Map<UUID, UserProfile> profiles = profileRepository.findByUserIdIn(
            members.stream().map(m -> m.getUserId()).toList()
        ).stream().collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));

        return members.stream()
            .map(m -> {
                UserProfile p = profiles.get(m.getUserId());
                return new OrganizationMemberResponse(
                    m.getId(),
                    m.getUserId(),
                    p != null ? p.getUsername() : "unknown",
                    p != null ? p.getDisplayName() : "Member",
                    p != null ? p.getHeadline() : null,
                    m.getRole(),
                    m.getJoinedAt()
                );
            })
            .toList();
    }

    @Transactional
    public PendingInvitationResponse inviteMember(UUID orgId, UUID actorId, InviteMemberRequest req) {
        Organization org = organizationRepository.findById(orgId)
            .orElseThrow(() -> new ResourceNotFoundException("Organization not found."));
        requireOrgRole(orgId, actorId, "OWNER", "ADMIN");

        String identifier = req.identifier().trim();
        Optional<User> targetUser = identifier.contains("@")
            ? userRepository.findByNormalizedEmail(identifier.toLowerCase(Locale.ROOT))
            : profileRepository.findByUsername(identifier.toLowerCase(Locale.ROOT))
                .flatMap(p -> userRepository.findById(p.getUserId()));

        UUID inviteeUserId = targetUser.map(u -> u.getId()).orElse(null);
        String inviteeEmail = targetUser.map(u -> u.getNormalizedEmail())
            .orElse(identifier.contains("@") ? identifier.toLowerCase(Locale.ROOT) : null);

        if (inviteeEmail == null && inviteeUserId == null) {
            throw new ResourceNotFoundException("No registered builder matched username '" + identifier + "'.");
        }
        if (inviteeUserId != null && memberRepository.findByOrganizationIdAndUserIdAndStatus(orgId, inviteeUserId, "ACTIVE").isPresent()) {
            throw new ConflictException("ALREADY_MEMBER", "User is already an active member of this organization.");
        }
        if (inviteeEmail != null && invitationRepository.existsByResourceTypeAndResourceIdAndInviteeEmailIgnoreCaseAndStatus(
            "ORGANIZATION", orgId, inviteeEmail, "PENDING")) {
            throw new ConflictException("INVITATION_EXISTS", "A pending invitation already exists for this person.");
        }

        String rawToken = TokenHashUtil.generateOpaqueToken(24);
        Invitation invitation = new Invitation(
            UUID.randomUUID(),
            "ORGANIZATION",
            orgId,
            actorId,
            inviteeUserId,
            inviteeEmail,
            req.role(),
            null,
            TokenHashUtil.sha256Hex(rawToken),
            Instant.now().plus(Duration.ofDays(7))
        );
        invitationRepository.save(invitation);

        UserProfile inviterProfile = profileRepository.findById(actorId).orElse(null);
        String inviterName = inviterProfile != null ? inviterProfile.getDisplayName() : "Organization Admin";

        if (inviteeUserId != null) {
            notificationService.notifyUser(
                inviteeUserId,
                "INVITATIONS",
                "Organization invitation: " + org.getName(),
                inviterName + " invited you to join " + org.getName() + " as " + req.role() + ".",
                "/workspaces?tab=invitations",
                Map.of("organizationId", orgId.toString(), "invitationId", invitation.getId().toString(), "acceptToken", rawToken)
            );
        }

        auditService.record("ORGANIZATION_MEMBER_INVITED", "ORGANIZATION", orgId, Map.of("role", req.role()));
        return new PendingInvitationResponse(
            invitation.getId(),
            "ORGANIZATION",
            orgId,
            org.getName(),
            invitation.getIntendedRole(),
            null,
            inviterName,
            inviteeEmail != null ? inviteeEmail : identifier,
            rawToken,
            invitation.getExpiresAt(),
            invitation.getCreatedAt()
        );
    }

    @Transactional
    public void acceptInvitationByToken(String rawToken, UUID acceptingUserId) {
        Invitation invitation = invitationRepository.findByTokenHash(TokenHashUtil.sha256Hex(rawToken))
            .orElseThrow(() -> new ResourceNotFoundException("Invitation not found or invalid."));
        acceptInvitationEntity(invitation, acceptingUserId);
    }

    @Transactional
    public void acceptOrganizationInvitationById(UUID invitationId, UUID acceptingUserId) {
        Invitation invitation = invitationRepository.findById(invitationId)
            .orElseThrow(() -> new ResourceNotFoundException("Invitation not found."));
        acceptInvitationEntity(invitation, acceptingUserId);
    }

    @Transactional
    public void declineInvitationById(UUID invitationId, UUID userId) {
        Invitation invitation = invitationRepository.findById(invitationId)
            .orElseThrow(() -> new ResourceNotFoundException("Invitation not found."));
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        verifyInviteeMatches(invitation, user);
        if (!"PENDING".equals(invitation.getStatus())) {
            throw new BadRequestException("Invitation is no longer pending.");
        }
        invitation.decline();
        invitationRepository.save(invitation);
    }

    @Transactional
    public OrganizationMemberResponse updateMemberRole(UUID orgId, UUID targetUserId, UUID actorId, UpdateMemberRoleRequest req) {
        OrganizationMember actor = requireOrgRole(orgId, actorId, "OWNER", "ADMIN");
        OrganizationMember target = memberRepository.findByOrganizationIdAndUserIdAndStatus(orgId, targetUserId, "ACTIVE")
            .orElseThrow(() -> new ResourceNotFoundException("Organization member not found."));

        if (actorId.equals(targetUserId) && !actor.getRole().equals(req.role())) {
            // Prevent self-promotion; allow self-demotion only if another owner remains
            if (roleRank(req.role()) > roleRank(actor.getRole())) {
                throw new ForbiddenActionException("You cannot promote your own organization role.");
            }
        }
        if ("OWNER".equals(req.role()) || "OWNER".equals(target.getRole())) {
            if (!"OWNER".equals(actor.getRole())) {
                throw new ForbiddenActionException("Only an organization OWNER can grant or modify OWNER role.");
            }
        }
        if ("ADMIN".equals(target.getRole()) && !"OWNER".equals(actor.getRole())) {
            throw new ForbiddenActionException("Only an organization OWNER can change an ADMIN's role.");
        }
        if ("OWNER".equals(target.getRole()) && !"OWNER".equals(req.role())) {
            long owners = memberRepository.countByOrganizationIdAndRoleAndStatus(orgId, "OWNER", "ACTIVE");
            if (owners <= 1) {
                throw new BadRequestException("LAST_OWNER", "Cannot demote the last remaining organization owner.");
            }
        }

        String oldRole = target.getRole();
        target.setRole(req.role());
        memberRepository.save(target);
        revalidateWorkspaceStreams(targetUserId, "Organization role updated.");
        auditService.record(
            "ORGANIZATION_ROLE_UPDATED",
            "ORGANIZATION",
            orgId,
            Map.of("targetUserId", targetUserId.toString(), "fromRole", oldRole, "toRole", req.role())
        );

        UserProfile p = profileRepository.findById(targetUserId).orElse(null);
        return new OrganizationMemberResponse(
            target.getId(),
            target.getUserId(),
            p != null ? p.getUsername() : "unknown",
            p != null ? p.getDisplayName() : "Member",
            p != null ? p.getHeadline() : null,
            target.getRole(),
            target.getJoinedAt()
        );
    }

    @Transactional
    public void removeMember(UUID orgId, UUID targetUserId, UUID actorId) {
        OrganizationMember actor = requireOrgRole(orgId, actorId, "OWNER", "ADMIN");
        OrganizationMember target = memberRepository.findByOrganizationIdAndUserIdAndStatus(orgId, targetUserId, "ACTIVE")
            .orElseThrow(() -> new ResourceNotFoundException("Organization member not found."));

        if ("OWNER".equals(target.getRole())) {
            if (!"OWNER".equals(actor.getRole())) {
                throw new ForbiddenActionException("Only an OWNER can remove an organization owner.");
            }
            long owners = memberRepository.countByOrganizationIdAndRoleAndStatus(orgId, "OWNER", "ACTIVE");
            if (owners <= 1) {
                throw new BadRequestException("LAST_OWNER", "Cannot remove the last remaining organization owner.");
            }
        }
        if ("ADMIN".equals(target.getRole()) && !"OWNER".equals(actor.getRole()) && !actorId.equals(targetUserId)) {
            throw new ForbiddenActionException("Only an OWNER can remove an ADMIN.");
        }

        target.markRemoved();
        memberRepository.save(target);
        revalidateWorkspaceStreams(targetUserId, "Removed from organization.");
        auditService.record("ORGANIZATION_MEMBER_REMOVED", "ORGANIZATION", orgId, Map.of("targetUserId", targetUserId.toString()));
    }

    private void revalidateWorkspaceStreams(UUID userId, String reason) {
        if (realtimeSessionRegistry == null || realtimeSessionRegistry.activeSessionCount(userId) == 0) {
            return;
        }
        SynergiaUserPrincipal targetPrincipal = userAuthStateService.findCurrentState(userId)
            .map(s -> new SynergiaUserPrincipal(s.userId(), s.email(), s.platformRole()))
            .orElse(new SynergiaUserPrincipal(userId, "", "USER"));
        realtimeSessionRegistry.revalidateUserWorkspaces(
            userId,
            wsId -> workspaceAccessGuard.hasReadAccess(wsId, targetPrincipal),
            reason
        );
    }

    @Transactional(readOnly = true)
    public List<PendingInvitationResponse> listPendingForUser(UUID userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        List<Invitation> byUser = invitationRepository.findByInviteeUserIdAndStatusOrderByCreatedAtDesc(userId, "PENDING");
        List<Invitation> byEmail = invitationRepository.findByInviteeEmailIgnoreCaseAndStatusOrderByCreatedAtDesc(user.getNormalizedEmail(), "PENDING");
        Map<UUID, Invitation> combined = new java.util.LinkedHashMap<>();
        byUser.forEach(i -> combined.put(i.getId(), i));
        byEmail.forEach(i -> combined.putIfAbsent(i.getId(), i));

        List<Invitation> validInvs = combined.values().stream()
            .filter(i -> !i.isExpired() && "ORGANIZATION".equals(i.getResourceType()))
            .toList();
        if (validInvs.isEmpty()) {
            return List.of();
        }
        List<UUID> orgIds = validInvs.stream().map(i -> i.getResourceId()).distinct().toList();
        Map<UUID, Organization> orgsById = organizationRepository.findByIdIn(orgIds).stream()
            .collect(Collectors.toMap(o -> o.getId(), Function.identity()));
        List<UUID> inviterIds = validInvs.stream().map(i -> i.getInviterId()).distinct().toList();
        Map<UUID, UserProfile> invitersById = inviterIds.isEmpty() ? Map.of() :
            profileRepository.findByUserIdIn(inviterIds).stream()
                .collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));

        return validInvs.stream()
            .map(i -> {
                Organization org = orgsById.get(i.getResourceId());
                UserProfile inviter = invitersById.get(i.getInviterId());
                return new PendingInvitationResponse(
                    i.getId(),
                    i.getResourceType(),
                    i.getResourceId(),
                    org != null ? org.getName() : "Organization",
                    i.getIntendedRole(),
                    i.getResponsibilities(),
                    inviter != null ? inviter.getDisplayName() : "Admin",
                    user.getEmail(),
                    null,
                    i.getExpiresAt(),
                    i.getCreatedAt()
                );
            })
            .toList();
    }

    public OrganizationMember requireOrgRole(UUID orgId, UUID userId, String... allowedRoles) {
        OrganizationMember member = memberRepository.findByOrganizationIdAndUserIdAndStatus(orgId, userId, "ACTIVE")
            .orElseThrow(() -> new ForbiddenActionException("You are not a member of this organization."));
        for (String role : allowedRoles) {
            if (role.equals(member.getRole())) {
                return member;
            }
        }
        throw new ForbiddenActionException("Your organization role (" + member.getRole() + ") cannot perform this action.");
    }

    public OrganizationMember requireOrgMembership(UUID orgId, UUID userId) {
        return memberRepository.findByOrganizationIdAndUserIdAndStatus(orgId, userId, "ACTIVE")
            .orElseThrow(() -> new ForbiddenActionException("You are not a member of this organization."));
    }

    public boolean isOrgChallengeManager(UUID orgId, UUID userId) {
        return memberRepository.findByOrganizationIdAndUserIdAndStatus(orgId, userId, "ACTIVE")
            .map(m -> List.of("OWNER", "ADMIN", "CHALLENGE_MANAGER").contains(m.getRole()))
            .orElse(false);
    }

    private void acceptInvitationEntity(Invitation invitation, UUID acceptingUserId) {
        if (!"ORGANIZATION".equals(invitation.getResourceType())) {
            throw new BadRequestException("Use the team invitation endpoint for team invitations.");
        }
        if (!"PENDING".equals(invitation.getStatus())) {
            throw new BadRequestException("Invitation is no longer pending.");
        }
        if (invitation.isExpired()) {
            throw new BadRequestException("Invitation has expired.");
        }
        User user = userRepository.findById(acceptingUserId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        verifyInviteeMatches(invitation, user);

        if (memberRepository.findByOrganizationIdAndUserIdAndStatus(invitation.getResourceId(), acceptingUserId, "ACTIVE").isEmpty()) {
            memberRepository.save(new OrganizationMember(
                UUID.randomUUID(), invitation.getResourceId(), acceptingUserId, invitation.getIntendedRole()
            ));
        }
        invitation.accept();
        invitationRepository.save(invitation);
        auditService.record("ORGANIZATION_INVITATION_ACCEPTED", "ORGANIZATION", invitation.getResourceId(), Map.of());
    }

    private void verifyInviteeMatches(Invitation invitation, User user) {
        boolean matchesUser = invitation.getInviteeUserId() != null && invitation.getInviteeUserId().equals(user.getId());
        boolean matchesEmail = invitation.getInviteeEmail() != null
            && invitation.getInviteeEmail().equalsIgnoreCase(user.getNormalizedEmail());
        if (!matchesUser && !matchesEmail) {
            throw new ForbiddenActionException("This invitation belongs to a different user.");
        }
    }

    private String resolveViewerRole(UUID orgId, Optional<SynergiaUserPrincipal> viewer) {
        return viewer.flatMap(v -> memberRepository.findByOrganizationIdAndUserIdAndStatus(orgId, v.userId(), "ACTIVE"))
            .map(m -> m.getRole())
            .orElse(null);
    }

    private void enforceOrgVisibility(Organization org, String myRole, Optional<SynergiaUserPrincipal> viewer) {
        boolean isAdmin = viewer.map(p -> p.isAdmin()).orElse(false);
        if ("PRIVATE".equals(org.getVisibility()) && myRole == null && !isAdmin) {
            throw new ResourceNotFoundException("Organization not found.");
        }
        if ("MEMBERS_ONLY".equals(org.getVisibility()) && viewer.isEmpty()) {
            throw new ResourceNotFoundException("Organization is visible to authenticated members only.");
        }
    }

    private int roleRank(String role) {
        return switch (role) {
            case "OWNER" -> 4;
            case "ADMIN" -> 3;
            case "CHALLENGE_MANAGER" -> 2;
            default -> 1;
        };
    }

    private String generateUniqueSlug(String name) {
        String base = name.toLowerCase(Locale.ROOT)
            .replaceAll("[^a-z0-9]+", "-")
            .replaceAll("(^-|-$)", "");
        if (base.isBlank()) base = "org";
        if (base.length() > 60) base = base.substring(0, 60);
        String candidate = base;
        int n = 1;
        while (organizationRepository.existsBySlug(candidate)) {
            candidate = base + "-" + (++n);
        }
        return candidate;
    }

    public OrganizationSummaryResponse toSummary(Organization org, String myRole, long memberCount) {
        return new OrganizationSummaryResponse(
            org.getId(),
            org.getName(),
            org.getSlug(),
            org.getDescription(),
            org.getOrgType(),
            org.getWebsite(),
            org.getLogoUrl(),
            org.getVisibility(),
            org.getVerificationStatus(),
            org.getStatus(),
            myRole,
            memberCount,
            org.getCreatedAt()
        );
    }
}
