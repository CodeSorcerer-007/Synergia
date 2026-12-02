package com.synergia.platform.workspace.service;

import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.challenge.service.ChallengeService;
import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.evaluation.repository.EvaluatorAssignmentRepository;
import com.synergia.platform.team.domain.TeamMember;
import com.synergia.platform.team.repository.TeamMemberRepository;
import com.synergia.platform.workspace.domain.Workspace;
import com.synergia.platform.workspace.repository.WorkspaceRepository;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class WorkspaceAccessGuard {

    public record WorkspaceAccessContext(
        Workspace workspace,
        Challenge challenge,
        String workspaceRole,
        boolean isOrgManager,
        boolean isEvaluator,
        boolean canWriteCollaboration,
        boolean canSubmitDeliverables
    ) {}

    private final WorkspaceRepository workspaceRepository;
    private final ChallengeRepository challengeRepository;
    private final ChallengeService challengeService;
    private final TeamMemberRepository teamMemberRepository;
    private final EvaluatorAssignmentRepository evaluatorAssignmentRepository;

    public WorkspaceAccessGuard(
        WorkspaceRepository workspaceRepository,
        ChallengeRepository challengeRepository,
        ChallengeService challengeService,
        TeamMemberRepository teamMemberRepository,
        EvaluatorAssignmentRepository evaluatorAssignmentRepository
    ) {
        this.workspaceRepository = workspaceRepository;
        this.challengeRepository = challengeRepository;
        this.challengeService = challengeService;
        this.teamMemberRepository = teamMemberRepository;
        this.evaluatorAssignmentRepository = evaluatorAssignmentRepository;
    }

    public WorkspaceAccessContext requireReadAccess(UUID workspaceId, SynergiaUserPrincipal actor) {
        Workspace ws = workspaceRepository.findById(workspaceId)
            .orElseThrow(() -> new ResourceNotFoundException("Workspace not found."));
        Challenge challenge = challengeRepository.findWithCategoryById(ws.getChallengeId())
            .orElseThrow(() -> new ResourceNotFoundException("Challenge not found."));

        Optional<TeamMember> tm = teamMemberRepository.findByTeamIdAndUserIdAndStatus(ws.getTeamId(), actor.userId(), "ACTIVE");
        boolean isManager = challengeService.canUserManage(challenge, actor);
        boolean isAssignedEvaluator = evaluatorAssignmentRepository.findByChallengeIdAndWorkspaceIdAndEvaluatorId(
            challenge.getId(), workspaceId, actor.userId()).isPresent()
            || evaluatorAssignmentRepository.findByChallengeIdAndWorkspaceIdAndEvaluatorId(
                challenge.getId(), null, actor.userId()).isPresent();

        String teamRole = tm.map(TeamMember::getRole).orElse(null);
        boolean isTeamEvaluator = "EVALUATOR".equals(teamRole);
        boolean isEvaluator = isAssignedEvaluator || isTeamEvaluator;

        if (tm.isEmpty() && !isManager && !isEvaluator) {
            throw new ForbiddenActionException("You do not have access to this private workspace.");
        }

        boolean canWriteCollab = tm.isPresent() && Set.of("TEAM_LEAD", "CONTRIBUTOR", "MENTOR").contains(teamRole);
        boolean canSubmit = "TEAM_LEAD".equals(teamRole) || "CONTRIBUTOR".equals(teamRole);
        String effectiveRole = teamRole != null ? teamRole : (isManager ? "PUBLISHER_OVERSIGHT" : "EVALUATOR");

        return new WorkspaceAccessContext(ws, challenge, effectiveRole, isManager, isEvaluator, canWriteCollab, canSubmit);
    }

    public WorkspaceAccessContext requireCollaborationWrite(UUID workspaceId, SynergiaUserPrincipal actor) {
        WorkspaceAccessContext ctx = requireReadAccess(workspaceId, actor);
        if (!ctx.canWriteCollaboration()) {
            throw new ForbiddenActionException("Evaluators and read-only reviewers cannot modify workspace tasks, milestones, or research.");
        }
        return ctx;
    }

    public WorkspaceAccessContext requireDeliverableAuthor(UUID workspaceId, SynergiaUserPrincipal actor) {
        WorkspaceAccessContext ctx = requireReadAccess(workspaceId, actor);
        if (!ctx.canSubmitDeliverables()) {
            throw new ForbiddenActionException("Only active team leads or contributors can submit deliverables.");
        }
        return ctx;
    }

    public boolean hasReadAccess(UUID workspaceId, SynergiaUserPrincipal actor) {
        try {
            requireReadAccess(workspaceId, actor);
            return true;
        } catch (Exception ex) {
            return false;
        }
    }
}
