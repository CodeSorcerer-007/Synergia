package com.synergia.platform.workspace.service;

import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.decision.domain.DecisionRecord;
import com.synergia.platform.decision.repository.DecisionRecordRepository;
import com.synergia.platform.discussion.domain.TaskComment;
import com.synergia.platform.discussion.repository.TaskCommentRepository;
import com.synergia.platform.evaluation.domain.EvaluatorAssignment;
import com.synergia.platform.evaluation.repository.EvaluatorAssignmentRepository;
import com.synergia.platform.milestone.domain.Milestone;
import com.synergia.platform.milestone.repository.MilestoneRepository;
import com.synergia.platform.research.domain.ResearchItem;
import com.synergia.platform.research.repository.ResearchItemRepository;
import com.synergia.platform.task.domain.Task;
import com.synergia.platform.task.repository.TaskRepository;
import com.synergia.platform.team.domain.Team;
import com.synergia.platform.team.domain.TeamMember;
import com.synergia.platform.team.repository.TeamMemberRepository;
import com.synergia.platform.team.repository.TeamRepository;
import com.synergia.platform.team.service.TeamService;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.workspace.api.WorkspaceDtos.*;
import com.synergia.platform.workspace.domain.Workspace;
import com.synergia.platform.workspace.repository.WorkspaceRepository;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Facade for workspace overview, membership summaries, and activity feeds; delegates planning,
 * discussion, and knowledge workflows to cohesive domain services.
 */
@Service
public class WorkspaceCollaborationService {

    private final WorkspaceAccessGuard accessGuard;
    private final WorkspaceRepository workspaceRepository;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final TeamService teamService;
    private final ChallengeRepository challengeRepository;
    private final EvaluatorAssignmentRepository evaluatorAssignmentRepository;
    private final MilestoneRepository milestoneRepository;
    private final TaskRepository taskRepository;
    private final TaskCommentRepository commentRepository;
    private final ResearchItemRepository researchRepository;
    private final DecisionRecordRepository decisionRepository;
    private final UserProfileRepository profileRepository;
    private final WorkspacePlanningService planningService;
    private final WorkspaceDiscussionService discussionService;
    private final WorkspaceKnowledgeService knowledgeService;

    public WorkspaceCollaborationService(
        WorkspaceAccessGuard accessGuard,
        WorkspaceRepository workspaceRepository,
        TeamRepository teamRepository,
        TeamMemberRepository teamMemberRepository,
        TeamService teamService,
        ChallengeRepository challengeRepository,
        EvaluatorAssignmentRepository evaluatorAssignmentRepository,
        MilestoneRepository milestoneRepository,
        TaskRepository taskRepository,
        TaskCommentRepository commentRepository,
        ResearchItemRepository researchRepository,
        DecisionRecordRepository decisionRepository,
        UserProfileRepository profileRepository,
        WorkspacePlanningService planningService,
        WorkspaceDiscussionService discussionService,
        WorkspaceKnowledgeService knowledgeService
    ) {
        this.accessGuard = accessGuard;
        this.workspaceRepository = workspaceRepository;
        this.teamRepository = teamRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.teamService = teamService;
        this.challengeRepository = challengeRepository;
        this.evaluatorAssignmentRepository = evaluatorAssignmentRepository;
        this.milestoneRepository = milestoneRepository;
        this.taskRepository = taskRepository;
        this.commentRepository = commentRepository;
        this.researchRepository = researchRepository;
        this.decisionRepository = decisionRepository;
        this.profileRepository = profileRepository;
        this.planningService = planningService;
        this.discussionService = discussionService;
        this.knowledgeService = knowledgeService;
    }

    @Transactional(readOnly = true)
    public List<MyWorkspaceSummaryResponse> listMyWorkspaces(UUID userId) {
        List<TeamMember> memberships = teamMemberRepository.findByUserIdAndStatusOrderByJoinedAtDesc(userId, "ACTIVE");
        Map<UUID, String> roleByTeam = memberships.stream()
            .collect(Collectors.toMap(m -> m.getTeamId(), m -> m.getRole(), (a, _) -> a));

        Map<UUID, Workspace> wsMap = new LinkedHashMap<>();
        if (!roleByTeam.isEmpty()) {
            workspaceRepository.findByTeamIdIn(roleByTeam.keySet())
                .forEach(w -> wsMap.put(w.getId(), w));
        }

        List<EvaluatorAssignment> evalAssignments = evaluatorAssignmentRepository.findByEvaluatorId(userId);
        List<UUID> assignedWsIds = evalAssignments.stream()
            .map(ea -> ea.getWorkspaceId())
            .filter(id -> id != null)
            .distinct()
            .toList();
        if (!assignedWsIds.isEmpty()) {
            workspaceRepository.findAllById(assignedWsIds)
                .forEach(w -> wsMap.putIfAbsent(w.getId(), w));
        }
        List<UUID> assignedChallengeIds = evalAssignments.stream()
            .filter(ea -> ea.getWorkspaceId() == null)
            .map(ea -> ea.getChallengeId())
            .distinct()
            .toList();
        if (!assignedChallengeIds.isEmpty()) {
            workspaceRepository.findByChallengeIdIn(assignedChallengeIds)
                .forEach(w -> wsMap.putIfAbsent(w.getId(), w));
        }

        if (wsMap.isEmpty()) {
            return List.of();
        }

        List<Workspace> workspaces = new ArrayList<>(wsMap.values());
        Map<UUID, Challenge> challenges = challengeRepository.findByIdIn(
            workspaces.stream().map(w -> w.getChallengeId()).distinct().toList()
        ).stream().collect(Collectors.toMap(c -> c.getId(), Function.identity()));
        Map<UUID, Team> teams = teamRepository.findByIdIn(
            workspaces.stream().map(w -> w.getTeamId()).distinct().toList()
        ).stream().collect(Collectors.toMap(t -> t.getId(), Function.identity()));

        List<UUID> workspaceIds = workspaces.stream().map(w -> w.getId()).toList();
        Map<UUID, List<Task>> tasksByWs = taskRepository.findByWorkspaceIdInOrderByDueAtAsc(workspaceIds)
            .stream().collect(Collectors.groupingBy(t -> t.getWorkspaceId()));
        Map<UUID, List<Milestone>> milestonesByWs = milestoneRepository
            .findByWorkspaceIdInOrderBySortOrderAscCreatedAtAsc(workspaceIds)
            .stream().collect(Collectors.groupingBy(m -> m.getWorkspaceId()));

        List<MyWorkspaceSummaryResponse> out = new ArrayList<>();
        for (Workspace w : workspaces) {
            Challenge c = challenges.get(w.getChallengeId());
            Team t = teams.get(w.getTeamId());
            List<Task> tasks = tasksByWs.getOrDefault(w.getId(), List.of());
            long activeTasks = tasks.stream().filter(tk -> !"CANCELLED".equals(tk.getStatus())).count();
            long doneTasks = tasks.stream().filter(tk -> "DONE".equals(tk.getStatus())).count();
            long openTasks = tasks.stream().filter(tk -> !Set.of("DONE", "CANCELLED").contains(tk.getStatus())).count();
            int pct = activeTasks == 0 ? 0 : (int) Math.round((doneTasks * 100.0) / activeTasks);
            Milestone nextMs = milestonesByWs.getOrDefault(w.getId(), List.of()).stream()
                .filter(m -> !"COMPLETED".equals(m.getStatus()) && !"ARCHIVED".equals(m.getStatus()))
                .findFirst().orElse(null);

            String role = roleByTeam.getOrDefault(w.getTeamId(), "EVALUATOR");
            boolean maskBlind = "EVALUATOR".equals(role) && c != null && c.isBlindEvaluation();
            out.add(new MyWorkspaceSummaryResponse(
                w.getId(),
                maskBlind ? "Blind Evaluation Workspace" : w.getTitle(),
                w.getStatus(),
                w.getChallengeId(),
                c != null ? c.getSlug() : "",
                c != null ? c.getTitle() : "Challenge",
                w.getTeamId(),
                maskBlind ? "Anonymous Team (Blind Review)" : (t != null ? t.getName() : "Team"),
                role,
                pct,
                openTasks,
                nextMs != null ? nextMs.getTitle() : null,
                nextMs != null ? nextMs.getDueAt() : null,
                w.isShowcase(),
                w.getUpdatedAt()
            ));
        }
        return out;
    }

    @Transactional(readOnly = true)
    public WorkspaceOverviewResponse getOverview(UUID workspaceId, SynergiaUserPrincipal actor) {
        var ctx = accessGuard.requireReadAccess(workspaceId, actor);
        Workspace ws = ctx.workspace();
        Challenge ch = ctx.challenge();

        var teamDto = teamService.getTeamForWorkspaceViewer(
            ws.getTeamId(),
            actor.userId(),
            ctx.isEvaluator(),
            ch.isBlindEvaluation() && ctx.isEvaluator()
        );
        List<Milestone> milestones = milestoneRepository.findByWorkspaceIdOrderBySortOrderAscCreatedAtAsc(workspaceId);
        List<Task> tasks = taskRepository.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);

        long activeTasks = tasks.stream().filter(t -> !"CANCELLED".equals(t.getStatus())).count();
        long doneTasks = tasks.stream().filter(t -> "DONE".equals(t.getStatus())).count();
        long blockedTasks = tasks.stream().filter(t -> "BLOCKED".equals(t.getStatus())).count();
        int overallPct = activeTasks == 0 ? 0 : (int) Math.round((doneTasks * 100.0) / activeTasks);

        List<MilestoneResponse> milestoneDtos = planningService.buildMilestoneResponses(milestones, tasks);

        boolean maskBlind = ch.isBlindEvaluation() && ctx.isEvaluator();
        return new WorkspaceOverviewResponse(
            ws.getId(),
            maskBlind ? "Blind Evaluation Workspace" : ws.getTitle(),
            ws.getStatus(),
            ch.getId(),
            ch.getSlug(),
            ch.getTitle(),
            ch.getProblemStatement(),
            ch.getExpectedDeliverables(),
            ch.getDueAt(),
            ctx.workspaceRole(),
            ctx.canWriteCollaboration(),
            ctx.canSubmitDeliverables(),
            ctx.isOrgManager(),
            ctx.isEvaluator(),
            teamDto,
            overallPct,
            activeTasks,
            doneTasks,
            blockedTasks,
            milestoneDtos,
            ws.isShowcase(),
            ws.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<ActivityEventItem> getWorkspaceActivity(UUID workspaceId, SynergiaUserPrincipal actor) {
        var ctx = accessGuard.requireReadAccess(workspaceId, actor);
        boolean maskBlind = ctx.challenge().isBlindEvaluation() && ctx.isEvaluator();
        List<Milestone> milestones = milestoneRepository.findByWorkspaceIdOrderBySortOrderAscCreatedAtAsc(workspaceId);
        List<Task> tasks = taskRepository.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);
        List<ResearchItem> research = researchRepository.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);
        List<DecisionRecord> decisions = decisionRepository.findByWorkspaceIdOrderByDecidedAtDesc(workspaceId);
        List<TaskComment> comments = commentRepository.findByWorkspaceIdAndTaskIdIsNullOrderByCreatedAtAsc(workspaceId);

        Map<UUID, String> names;
        if (maskBlind) {
            names = Map.of();
        } else {
            Set<UUID> actorIds = new HashSet<>();
            milestones.forEach(m -> actorIds.add(m.getCreatedBy()));
            tasks.forEach(t -> actorIds.add(t.getCreatedBy()));
            research.forEach(r -> actorIds.add(r.getAddedBy()));
            decisions.forEach(d -> actorIds.add(d.getOwnerId()));
            comments.forEach(c -> actorIds.add(c.getAuthorId()));
            names = actorIds.isEmpty() ? Map.of() :
                profileRepository.findByUserIdIn(actorIds).stream()
                    .collect(Collectors.toMap(p -> p.getUserId(), p -> p.getDisplayName()));
        }
        String fallbackName = maskBlind ? "Team Participant" : "Member";

        List<ActivityEventItem> items = new ArrayList<>();
        milestones.forEach(m -> items.add(new ActivityEventItem("MILESTONE", "Milestone: " + m.getTitle(), names.getOrDefault(m.getCreatedBy(), fallbackName), m.getCreatedAt())));
        tasks.stream().limit(25).forEach(t -> items.add(new ActivityEventItem("TASK", "Task (" + formatActivityStatus(t.getStatus()) + "): " + t.getTitle(), names.getOrDefault(t.getCreatedBy(), fallbackName), t.getUpdatedAt())));
        research.forEach(r -> items.add(new ActivityEventItem("RESEARCH", "Research added: " + r.getTitle(), names.getOrDefault(r.getAddedBy(), fallbackName), r.getCreatedAt())));
        decisions.forEach(d -> items.add(new ActivityEventItem("DECISION", "Decision (" + formatActivityStatus(d.getStatus()) + "): " + d.getTitle(), names.getOrDefault(d.getOwnerId(), fallbackName), d.getDecidedAt())));
        comments.stream().filter(c -> !c.isHidden()).forEach(c -> items.add(new ActivityEventItem("DISCUSSION", "Posted a workspace update", names.getOrDefault(c.getAuthorId(), fallbackName), c.getCreatedAt())));

        items.sort(Comparator.comparing((ActivityEventItem item) -> item.timestamp()).reversed());
        return items.stream().limit(40).toList();
    }

    private String formatActivityStatus(String raw) {
        if (raw == null || raw.isBlank()) {
            return "Updated";
        }
        return switch (raw) {
            case "TODO" -> "To Do";
            case "IN_PROGRESS" -> "In Progress";
            case "IN_REVIEW" -> "In Review";
            case "DONE" -> "Done";
            case "BLOCKED" -> "Blocked";
            case "CANCELLED" -> "Cancelled";
            case "PROPOSED" -> "Proposed";
            case "ACCEPTED" -> "Accepted";
            case "SUPERSEDED" -> "Superseded";
            default -> raw.replace('_', ' ');
        };
    }

    public List<MilestoneResponse> listMilestones(UUID workspaceId, SynergiaUserPrincipal actor) {
        return planningService.listMilestones(workspaceId, actor);
    }

    public MilestoneResponse createMilestone(UUID workspaceId, SynergiaUserPrincipal actor, CreateMilestoneRequest req) {
        return planningService.createMilestone(workspaceId, actor, req);
    }

    public MilestoneResponse updateMilestone(UUID milestoneId, SynergiaUserPrincipal actor, UpdateMilestoneRequest req) {
        return planningService.updateMilestone(milestoneId, actor, req);
    }

    public List<TaskResponse> listTasks(UUID workspaceId, SynergiaUserPrincipal actor) {
        return planningService.listTasks(workspaceId, actor);
    }

    public List<TaskResponse> listMyAssignedTasks(UUID userId) {
        return planningService.listMyAssignedTasks(userId);
    }

    public TaskResponse createTaskInMilestone(UUID milestoneId, SynergiaUserPrincipal actor, CreateTaskRequest req) {
        return planningService.createTaskInMilestone(milestoneId, actor, req);
    }

    public TaskResponse createTask(UUID workspaceId, SynergiaUserPrincipal actor, CreateTaskRequest req) {
        return planningService.createTask(workspaceId, actor, req);
    }

    public TaskResponse updateTask(UUID taskId, SynergiaUserPrincipal actor, UpdateTaskRequest req) {
        return planningService.updateTask(taskId, actor, req);
    }

    public List<TaskHistoryResponse> getTaskHistory(UUID taskId, SynergiaUserPrincipal actor) {
        return planningService.getTaskHistory(taskId, actor);
    }

    public List<CommentResponse> listWorkspaceDiscussions(UUID workspaceId, SynergiaUserPrincipal actor) {
        return discussionService.listWorkspaceDiscussions(workspaceId, actor);
    }

    public CommentResponse postWorkspaceDiscussion(UUID workspaceId, SynergiaUserPrincipal actor, CreateCommentRequest req) {
        return discussionService.postWorkspaceDiscussion(workspaceId, actor, req);
    }

    public List<CommentResponse> listTaskComments(UUID taskId, SynergiaUserPrincipal actor) {
        return discussionService.listTaskComments(taskId, actor);
    }

    public CommentResponse postTaskComment(UUID taskId, SynergiaUserPrincipal actor, CreateCommentRequest req) {
        return discussionService.postTaskComment(taskId, actor, req);
    }

    public List<ResearchItemResponse> listResearch(UUID workspaceId, SynergiaUserPrincipal actor) {
        return knowledgeService.listResearch(workspaceId, actor);
    }

    public ResearchItemResponse addResearchItem(UUID workspaceId, SynergiaUserPrincipal actor, CreateResearchItemRequest req) {
        return knowledgeService.addResearchItem(workspaceId, actor, req);
    }

    public List<DecisionRecordResponse> listDecisions(UUID workspaceId, SynergiaUserPrincipal actor) {
        return knowledgeService.listDecisions(workspaceId, actor);
    }

    public DecisionRecordResponse addDecision(UUID workspaceId, SynergiaUserPrincipal actor, CreateDecisionRequest req) {
        return knowledgeService.addDecision(workspaceId, actor, req);
    }
}
