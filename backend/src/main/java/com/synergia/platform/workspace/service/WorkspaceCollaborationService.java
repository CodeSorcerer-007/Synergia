package com.synergia.platform.workspace.service;

import com.synergia.platform.attachment.repository.AttachmentRepository;
import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ConflictException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.validation.UrlValidator;
import com.synergia.platform.decision.domain.DecisionRecord;
import com.synergia.platform.decision.repository.DecisionRecordRepository;
import com.synergia.platform.discussion.domain.TaskComment;
import com.synergia.platform.discussion.repository.TaskCommentRepository;
import com.synergia.platform.evaluation.domain.EvaluatorAssignment;
import com.synergia.platform.evaluation.repository.EvaluatorAssignmentRepository;
import com.synergia.platform.milestone.domain.Milestone;
import com.synergia.platform.milestone.repository.MilestoneRepository;
import com.synergia.platform.notification.service.NotificationService;
import com.synergia.platform.research.domain.ResearchItem;
import com.synergia.platform.research.repository.ResearchItemRepository;
import com.synergia.platform.task.domain.Task;
import com.synergia.platform.task.domain.TaskHistory;
import com.synergia.platform.task.repository.TaskHistoryRepository;
import com.synergia.platform.task.repository.TaskRepository;
import com.synergia.platform.team.domain.Team;
import com.synergia.platform.team.domain.TeamMember;
import com.synergia.platform.team.repository.TeamMemberRepository;
import com.synergia.platform.team.repository.TeamRepository;
import com.synergia.platform.team.service.TeamService;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.workspace.api.WorkspaceDtos.*;
import com.synergia.platform.workspace.domain.Workspace;
import com.synergia.platform.workspace.repository.WorkspaceRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkspaceCollaborationService {

    private static final Pattern MENTION_PATTERN = Pattern.compile("@([a-z0-9][a-z0-9\\-]{1,48})");

    private final WorkspaceAccessGuard accessGuard;
    private final WorkspaceRepository workspaceRepository;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final TeamService teamService;
    private final ChallengeRepository challengeRepository;
    private final EvaluatorAssignmentRepository evaluatorAssignmentRepository;
    private final MilestoneRepository milestoneRepository;
    private final TaskRepository taskRepository;
    private final TaskHistoryRepository taskHistoryRepository;
    private final TaskCommentRepository commentRepository;
    private final ResearchItemRepository researchRepository;
    private final DecisionRecordRepository decisionRepository;
    private final AttachmentRepository attachmentRepository;
    private final UserProfileRepository profileRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final SimpMessagingTemplate messagingTemplate;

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
        TaskHistoryRepository taskHistoryRepository,
        TaskCommentRepository commentRepository,
        ResearchItemRepository researchRepository,
        DecisionRecordRepository decisionRepository,
        AttachmentRepository attachmentRepository,
        UserProfileRepository profileRepository,
        NotificationService notificationService,
        AuditService auditService,
        SimpMessagingTemplate messagingTemplate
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
        this.taskHistoryRepository = taskHistoryRepository;
        this.commentRepository = commentRepository;
        this.researchRepository = researchRepository;
        this.decisionRepository = decisionRepository;
        this.attachmentRepository = attachmentRepository;
        this.profileRepository = profileRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional(readOnly = true)
    public List<MyWorkspaceSummaryResponse> listMyWorkspaces(UUID userId) {
        List<TeamMember> memberships = teamMemberRepository.findByUserIdAndStatusOrderByJoinedAtDesc(userId, "ACTIVE");
        Map<UUID, String> roleByTeam = memberships.stream()
            .collect(Collectors.toMap(TeamMember::getTeamId, TeamMember::getRole, (a, b) -> a));

        Map<UUID, Workspace> wsMap = new LinkedHashMap<>();
        if (!roleByTeam.isEmpty()) {
            workspaceRepository.findByTeamIdIn(roleByTeam.keySet())
                .forEach(w -> wsMap.put(w.getId(), w));
        }

        // Include workspaces assigned for evaluation
        for (EvaluatorAssignment ea : evaluatorAssignmentRepository.findByEvaluatorId(userId)) {
            if (ea.getWorkspaceId() != null) {
                workspaceRepository.findById(ea.getWorkspaceId()).ifPresent(w -> wsMap.putIfAbsent(w.getId(), w));
            } else {
                workspaceRepository.findByChallengeIdOrderByCreatedAtDesc(ea.getChallengeId())
                    .forEach(w -> wsMap.putIfAbsent(w.getId(), w));
            }
        }

        if (wsMap.isEmpty()) {
            return List.of();
        }

        List<Workspace> workspaces = new ArrayList<>(wsMap.values());
        Map<UUID, Challenge> challenges = challengeRepository.findByIdIn(
            workspaces.stream().map(Workspace::getChallengeId).distinct().toList()
        ).stream().collect(Collectors.toMap(Challenge::getId, Function.identity()));
        Map<UUID, Team> teams = teamRepository.findByIdIn(
            workspaces.stream().map(Workspace::getTeamId).distinct().toList()
        ).stream().collect(Collectors.toMap(Team::getId, Function.identity()));

        List<UUID> workspaceIds = workspaces.stream().map(Workspace::getId).toList();
        Map<UUID, List<Task>> tasksByWs = taskRepository.findByWorkspaceIdInOrderByDueAtAsc(workspaceIds)
            .stream().collect(Collectors.groupingBy(Task::getWorkspaceId));
        Map<UUID, List<Milestone>> milestonesByWs = milestoneRepository
            .findByWorkspaceIdInOrderBySortOrderAscCreatedAtAsc(workspaceIds)
            .stream().collect(Collectors.groupingBy(Milestone::getWorkspaceId));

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
            out.add(new MyWorkspaceSummaryResponse(
                w.getId(),
                w.getTitle(),
                w.getStatus(),
                w.getChallengeId(),
                c != null ? c.getSlug() : "",
                c != null ? c.getTitle() : "Challenge",
                w.getTeamId(),
                t != null ? t.getName() : "Team",
                role,
                pct,
                openTasks,
                nextMs != null ? nextMs.getTitle() : null,
                nextMs != null ? nextMs.getDueAt() : null,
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

        List<MilestoneResponse> milestoneDtos = buildMilestoneResponses(milestones, tasks);

        return new WorkspaceOverviewResponse(
            ws.getId(),
            ws.getTitle(),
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
            ws.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<MilestoneResponse> listMilestones(UUID workspaceId, SynergiaUserPrincipal actor) {
        accessGuard.requireReadAccess(workspaceId, actor);
        List<Milestone> milestones = milestoneRepository.findByWorkspaceIdOrderBySortOrderAscCreatedAtAsc(workspaceId);
        List<Task> tasks = taskRepository.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);
        return buildMilestoneResponses(milestones, tasks);
    }

    @Transactional
    public MilestoneResponse createMilestone(UUID workspaceId, SynergiaUserPrincipal actor, CreateMilestoneRequest req) {
        accessGuard.requireCollaborationWrite(workspaceId, actor);
        List<Milestone> existing = milestoneRepository.findByWorkspaceIdOrderBySortOrderAscCreatedAtAsc(workspaceId);
        int nextOrder = req.sortOrder() != null ? req.sortOrder() : existing.size();
        Milestone ms = new Milestone(
            UUID.randomUUID(),
            workspaceId,
            req.title().trim(),
            trimOrNull(req.description()),
            req.dueAt(),
            nextOrder,
            actor.userId()
        );
        milestoneRepository.save(ms);
        broadcastWorkspaceEvent(workspaceId, "MILESTONE_CREATED", Map.of("milestoneId", ms.getId()));
        return buildMilestoneResponses(List.of(ms), List.of()).getFirst();
    }

    @Transactional
    public MilestoneResponse updateMilestone(UUID milestoneId, SynergiaUserPrincipal actor, UpdateMilestoneRequest req) {
        Milestone ms = milestoneRepository.findById(milestoneId)
            .orElseThrow(() -> new ResourceNotFoundException("Milestone not found."));
        accessGuard.requireCollaborationWrite(ms.getWorkspaceId(), actor);

        if (req.title() != null) ms.setTitle(req.title().trim());
        if (req.description() != null) ms.setDescription(trimOrNull(req.description()));
        if (req.dueAt() != null) ms.setDueAt(req.dueAt());
        if (req.status() != null) ms.setStatus(req.status());
        if (req.sortOrder() != null) ms.setSortOrder(req.sortOrder());
        milestoneRepository.save(ms);

        List<Task> tasks = taskRepository.findByMilestoneId(milestoneId);
        broadcastWorkspaceEvent(ms.getWorkspaceId(), "MILESTONE_UPDATED", Map.of("milestoneId", milestoneId));
        return buildMilestoneResponses(List.of(ms), tasks).getFirst();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> listTasks(UUID workspaceId, SynergiaUserPrincipal actor) {
        accessGuard.requireReadAccess(workspaceId, actor);
        List<Task> tasks = taskRepository.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);
        return mapTaskResponses(workspaceId, tasks);
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> listMyAssignedTasks(UUID userId) {
        List<Task> tasks = taskRepository.findByAssigneeIdAndStatusNotInOrderByDueAtAsc(
            userId, List.of("DONE", "CANCELLED")
        );
        if (tasks.isEmpty()) return List.of();
        Map<UUID, Milestone> msMap = milestoneRepository.findAllById(
            tasks.stream().map(Task::getMilestoneId).filter(Objects::nonNull).distinct().toList()
        ).stream().collect(Collectors.toMap(Milestone::getId, Function.identity()));
        UserProfile me = profileRepository.findById(userId).orElse(null);

        return tasks.stream().map(t -> new TaskResponse(
            t.getId(),
            t.getWorkspaceId(),
            t.getMilestoneId(),
            t.getMilestoneId() != null && msMap.containsKey(t.getMilestoneId()) ? msMap.get(t.getMilestoneId()).getTitle() : null,
            t.getTitle(),
            t.getDescription(),
            t.getStatus(),
            t.getPriority(),
            t.getAssigneeId(),
            me != null ? me.getUsername() : null,
            me != null ? me.getDisplayName() : null,
            t.getDueAt(),
            t.getLabels(),
            t.getCreatedBy(),
            t.getVersion(),
            t.getCreatedAt(),
            t.getUpdatedAt()
        )).toList();
    }

    @Transactional
    public TaskResponse createTaskInMilestone(UUID milestoneId, SynergiaUserPrincipal actor, CreateTaskRequest req) {
        Milestone ms = milestoneRepository.findById(milestoneId)
            .orElseThrow(() -> new ResourceNotFoundException("Milestone not found."));
        CreateTaskRequest merged = new CreateTaskRequest(
            milestoneId, req.title(), req.description(), req.priority(), req.assigneeId(), req.dueAt(), req.labels()
        );
        return createTask(ms.getWorkspaceId(), actor, merged);
    }

    @Transactional
    public TaskResponse createTask(UUID workspaceId, SynergiaUserPrincipal actor, CreateTaskRequest req) {
        var ctx = accessGuard.requireCollaborationWrite(workspaceId, actor);
        if (req.milestoneId() != null) {
            Milestone ms = milestoneRepository.findById(req.milestoneId())
                .orElseThrow(() -> new ResourceNotFoundException("Milestone not found."));
            if (!ms.getWorkspaceId().equals(workspaceId)) {
                throw new BadRequestException("Milestone does not belong to this workspace.");
            }
        }
        if (req.assigneeId() != null) {
            requireTeamMember(ctx.workspace().getTeamId(), req.assigneeId());
        }

        Task task = new Task(
            UUID.randomUUID(),
            workspaceId,
            req.milestoneId(),
            req.title().trim(),
            trimOrNull(req.description()),
            req.priority(),
            req.assigneeId(),
            req.dueAt(),
            req.labels(),
            actor.userId()
        );
        taskRepository.save(task);
        taskHistoryRepository.save(new TaskHistory(
            UUID.randomUUID(), task.getId(), actor.userId(), "status", null, "TODO"
        ));

        if (req.assigneeId() != null && !req.assigneeId().equals(actor.userId())) {
            notificationService.notifyUser(
                req.assigneeId(),
                "WORKSPACE_ACTIVITY",
                "Task assigned: " + task.getTitle(),
                "You were assigned task '" + task.getTitle() + "' in " + ctx.workspace().getTitle() + ".",
                "/workspaces/" + workspaceId + "?tab=plan",
                Map.of("workspaceId", workspaceId.toString(), "taskId", task.getId().toString())
            );
        }
        broadcastWorkspaceEvent(workspaceId, "TASK_CREATED", Map.of("taskId", task.getId()));
        return mapTaskResponses(workspaceId, List.of(task)).getFirst();
    }

    @Transactional
    public TaskResponse updateTask(UUID taskId, SynergiaUserPrincipal actor, UpdateTaskRequest req) {
        Task task = taskRepository.findById(taskId)
            .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
        var ctx = accessGuard.requireCollaborationWrite(task.getWorkspaceId(), actor);

        if (req.expectedVersion() != null && !req.expectedVersion().equals(task.getVersion())) {
            throw new ConflictException("STALE_DATA", "Task was updated by another teammate. Refresh and try again.");
        }

        if (Boolean.TRUE.equals(req.clearMilestone())) {
            recordTaskChange(task.getId(), actor.userId(), "milestone", str(task.getMilestoneId()), null);
            task.setMilestoneId(null);
        } else if (req.milestoneId() != null && !req.milestoneId().equals(task.getMilestoneId())) {
            Milestone ms = milestoneRepository.findById(req.milestoneId())
                .orElseThrow(() -> new ResourceNotFoundException("Milestone not found."));
            if (!ms.getWorkspaceId().equals(task.getWorkspaceId())) {
                throw new BadRequestException("Milestone belongs to a different workspace.");
            }
            recordTaskChange(task.getId(), actor.userId(), "milestone", str(task.getMilestoneId()), req.milestoneId().toString());
            task.setMilestoneId(req.milestoneId());
        }

        if (req.title() != null && !req.title().trim().equals(task.getTitle())) {
            recordTaskChange(task.getId(), actor.userId(), "title", task.getTitle(), req.title().trim());
            task.setTitle(req.title().trim());
        }
        if (req.description() != null) {
            task.setDescription(trimOrNull(req.description()));
        }
        if (req.status() != null && !req.status().equals(task.getStatus())) {
            recordTaskChange(task.getId(), actor.userId(), "status", task.getStatus(), req.status());
            task.setStatus(req.status());
        }
        if (req.priority() != null && !req.priority().equals(task.getPriority())) {
            recordTaskChange(task.getId(), actor.userId(), "priority", task.getPriority(), req.priority());
            task.setPriority(req.priority());
        }
        if (Boolean.TRUE.equals(req.clearAssignee())) {
            recordTaskChange(task.getId(), actor.userId(), "assignee", str(task.getAssigneeId()), null);
            task.setAssigneeId(null);
        } else if (req.assigneeId() != null && !req.assigneeId().equals(task.getAssigneeId())) {
            requireTeamMember(ctx.workspace().getTeamId(), req.assigneeId());
            recordTaskChange(task.getId(), actor.userId(), "assignee", str(task.getAssigneeId()), req.assigneeId().toString());
            task.setAssigneeId(req.assigneeId());
            if (!req.assigneeId().equals(actor.userId())) {
                notificationService.notifyUser(
                    req.assigneeId(),
                    "WORKSPACE_ACTIVITY",
                    "Task assigned: " + task.getTitle(),
                    "You were assigned task '" + task.getTitle() + "' in " + ctx.workspace().getTitle() + ".",
                    "/workspaces/" + task.getWorkspaceId() + "?tab=plan",
                    Map.of("workspaceId", task.getWorkspaceId().toString(), "taskId", task.getId().toString())
                );
            }
        }
        if (req.dueAt() != null) {
            task.setDueAt(req.dueAt());
        }
        if (req.labels() != null) {
            task.setLabels(req.labels().stream().map(String::trim).distinct().toList());
        }

        taskRepository.saveAndFlush(task);
        broadcastWorkspaceEvent(task.getWorkspaceId(), "TASK_UPDATED", Map.of("taskId", task.getId(), "status", task.getStatus()));
        return mapTaskResponses(task.getWorkspaceId(), List.of(task)).getFirst();
    }

    @Transactional(readOnly = true)
    public List<TaskHistoryResponse> getTaskHistory(UUID taskId, SynergiaUserPrincipal actor) {
        Task task = taskRepository.findById(taskId)
            .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
        accessGuard.requireReadAccess(task.getWorkspaceId(), actor);
        List<TaskHistory> history = taskHistoryRepository.findByTaskIdOrderByCreatedAtDesc(taskId);
        Map<UUID, UserProfile> profiles = history.isEmpty() ? Map.of() :
            profileRepository.findByUserIdIn(history.stream().map(TaskHistory::getActorId).distinct().toList())
                .stream().collect(Collectors.toMap(UserProfile::getUserId, Function.identity()));
        return history.stream().map(h -> new TaskHistoryResponse(
            h.getId(),
            h.getActorId(),
            profiles.containsKey(h.getActorId()) ? profiles.get(h.getActorId()).getDisplayName() : "Member",
            h.getFieldName(),
            h.getOldValue(),
            h.getNewValue(),
            h.getCreatedAt()
        )).toList();
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> listWorkspaceDiscussions(UUID workspaceId, SynergiaUserPrincipal actor) {
        accessGuard.requireReadAccess(workspaceId, actor);
        return mapComments(commentRepository.findByWorkspaceIdAndTaskIdIsNullOrderByCreatedAtAsc(workspaceId));
    }

    @Transactional
    public CommentResponse postWorkspaceDiscussion(UUID workspaceId, SynergiaUserPrincipal actor, CreateCommentRequest req) {
        accessGuard.requireCollaborationWrite(workspaceId, actor);
        return createCommentInternal(workspaceId, null, actor.userId(), req);
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> listTaskComments(UUID taskId, SynergiaUserPrincipal actor) {
        Task task = taskRepository.findById(taskId)
            .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
        accessGuard.requireReadAccess(task.getWorkspaceId(), actor);
        return mapComments(commentRepository.findByTaskIdOrderByCreatedAtAsc(taskId));
    }

    @Transactional
    public CommentResponse postTaskComment(UUID taskId, SynergiaUserPrincipal actor, CreateCommentRequest req) {
        Task task = taskRepository.findById(taskId)
            .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
        accessGuard.requireCollaborationWrite(task.getWorkspaceId(), actor);
        return createCommentInternal(task.getWorkspaceId(), taskId, actor.userId(), req);
    }

    @Transactional(readOnly = true)
    public List<ResearchItemResponse> listResearch(UUID workspaceId, SynergiaUserPrincipal actor) {
        accessGuard.requireReadAccess(workspaceId, actor);
        List<ResearchItem> items = researchRepository.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);
        Map<UUID, UserProfile> profiles = items.isEmpty() ? Map.of() :
            profileRepository.findByUserIdIn(items.stream().map(ResearchItem::getAddedBy).distinct().toList())
                .stream().collect(Collectors.toMap(UserProfile::getUserId, Function.identity()));
        return items.stream().map(r -> new ResearchItemResponse(
            r.getId(),
            r.getWorkspaceId(),
            r.getTitle(),
            r.getUrl(),
            r.getAttachmentId(),
            r.getSummary(),
            r.getSourceType(),
            r.getTags(),
            r.getNotes(),
            r.getAddedBy(),
            profiles.containsKey(r.getAddedBy()) ? profiles.get(r.getAddedBy()).getDisplayName() : "Member",
            r.getCreatedAt()
        )).toList();
    }

    @Transactional
    public ResearchItemResponse addResearchItem(UUID workspaceId, SynergiaUserPrincipal actor, CreateResearchItemRequest req) {
        accessGuard.requireCollaborationWrite(workspaceId, actor);
        String validatedUrl = UrlValidator.requireSafeHttpUrl(req.url(), "Research URL");
        if (validatedUrl == null && req.attachmentId() == null) {
            throw new BadRequestException("MISSING_SOURCE", "Provide a valid URL or an uploaded file attachment.");
        }
        if (req.attachmentId() != null) {
            var att = attachmentRepository.findById(req.attachmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Attachment not found."));
            if (!"WORKSPACE".equals(att.getResourceType()) || !att.getResourceId().equals(workspaceId)) {
                throw new BadRequestException("Attachment does not belong to this workspace.");
            }
        }

        ResearchItem item = new ResearchItem(
            UUID.randomUUID(),
            workspaceId,
            req.title().trim(),
            validatedUrl,
            req.attachmentId(),
            trimOrNull(req.summary()),
            req.sourceType(),
            req.tags() != null ? req.tags().stream().map(String::trim).distinct().toList() : List.of(),
            trimOrNull(req.notes()),
            actor.userId()
        );
        researchRepository.save(item);
        broadcastWorkspaceEvent(workspaceId, "RESEARCH_ADDED", Map.of("researchItemId", item.getId()));
        UserProfile p = profileRepository.findById(actor.userId()).orElse(null);
        return new ResearchItemResponse(
            item.getId(), workspaceId, item.getTitle(), item.getUrl(), item.getAttachmentId(),
            item.getSummary(), item.getSourceType(), item.getTags(), item.getNotes(),
            actor.userId(), p != null ? p.getDisplayName() : "Member", item.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<DecisionRecordResponse> listDecisions(UUID workspaceId, SynergiaUserPrincipal actor) {
        accessGuard.requireReadAccess(workspaceId, actor);
        List<DecisionRecord> list = decisionRepository.findByWorkspaceIdOrderByDecidedAtDesc(workspaceId);
        Map<UUID, UserProfile> profiles = list.isEmpty() ? Map.of() :
            profileRepository.findByUserIdIn(list.stream().map(DecisionRecord::getOwnerId).distinct().toList())
                .stream().collect(Collectors.toMap(UserProfile::getUserId, Function.identity()));
        return list.stream().map(d -> new DecisionRecordResponse(
            d.getId(),
            d.getWorkspaceId(),
            d.getTitle(),
            d.getContext(),
            d.getDecisionText(),
            d.getAlternativesConsidered(),
            d.getConsequences(),
            d.getStatus(),
            d.getOwnerId(),
            profiles.containsKey(d.getOwnerId()) ? profiles.get(d.getOwnerId()).getDisplayName() : "Member",
            d.getSupersededById(),
            d.getDecidedAt(),
            d.getCreatedAt()
        )).toList();
    }

    @Transactional
    public DecisionRecordResponse addDecision(UUID workspaceId, SynergiaUserPrincipal actor, CreateDecisionRequest req) {
        accessGuard.requireCollaborationWrite(workspaceId, actor);
        UUID newId = UUID.randomUUID();

        if (req.supersedesDecisionId() != null) {
            DecisionRecord old = decisionRepository.findById(req.supersedesDecisionId())
                .orElseThrow(() -> new ResourceNotFoundException("Superseded decision record not found."));
            if (!old.getWorkspaceId().equals(workspaceId)) {
                throw new BadRequestException("Decision belongs to a different workspace.");
            }
            old.markSupersededBy(newId);
            decisionRepository.save(old);
        }

        DecisionRecord record = new DecisionRecord(
            newId,
            workspaceId,
            req.title().trim(),
            req.context().trim(),
            req.decisionText().trim(),
            trimOrNull(req.alternativesConsidered()),
            trimOrNull(req.consequences()),
            req.status(),
            actor.userId()
        );
        decisionRepository.save(record);
        auditService.record("DECISION_RECORDED", "WORKSPACE", workspaceId, Map.of("decisionId", newId.toString()));
        broadcastWorkspaceEvent(workspaceId, "DECISION_RECORDED", Map.of("decisionId", newId));
        UserProfile p = profileRepository.findById(actor.userId()).orElse(null);
        return new DecisionRecordResponse(
            record.getId(), workspaceId, record.getTitle(), record.getContext(), record.getDecisionText(),
            record.getAlternativesConsidered(), record.getConsequences(), record.getStatus(),
            actor.userId(), p != null ? p.getDisplayName() : "Member", null, record.getDecidedAt(), record.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<ActivityEventItem> getWorkspaceActivity(UUID workspaceId, SynergiaUserPrincipal actor) {
        accessGuard.requireReadAccess(workspaceId, actor);
        List<Milestone> milestones = milestoneRepository.findByWorkspaceIdOrderBySortOrderAscCreatedAtAsc(workspaceId);
        List<Task> tasks = taskRepository.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);
        List<ResearchItem> research = researchRepository.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);
        List<DecisionRecord> decisions = decisionRepository.findByWorkspaceIdOrderByDecidedAtDesc(workspaceId);
        List<TaskComment> comments = commentRepository.findByWorkspaceIdAndTaskIdIsNullOrderByCreatedAtAsc(workspaceId);

        Set<UUID> actorIds = new java.util.HashSet<>();
        milestones.forEach(m -> actorIds.add(m.getCreatedBy()));
        tasks.forEach(t -> actorIds.add(t.getCreatedBy()));
        research.forEach(r -> actorIds.add(r.getAddedBy()));
        decisions.forEach(d -> actorIds.add(d.getOwnerId()));
        comments.forEach(c -> actorIds.add(c.getAuthorId()));

        Map<UUID, String> names = actorIds.isEmpty() ? Map.of() :
            profileRepository.findByUserIdIn(actorIds).stream()
                .collect(Collectors.toMap(UserProfile::getUserId, UserProfile::getDisplayName));

        List<ActivityEventItem> items = new ArrayList<>();
        milestones.forEach(m -> items.add(new ActivityEventItem("MILESTONE", "Milestone: " + m.getTitle(), names.getOrDefault(m.getCreatedBy(), "Member"), m.getCreatedAt())));
        tasks.stream().limit(25).forEach(t -> items.add(new ActivityEventItem("TASK", "Task [" + t.getStatus() + "]: " + t.getTitle(), names.getOrDefault(t.getCreatedBy(), "Member"), t.getUpdatedAt())));
        research.forEach(r -> items.add(new ActivityEventItem("RESEARCH", "Research added: " + r.getTitle(), names.getOrDefault(r.getAddedBy(), "Member"), r.getCreatedAt())));
        decisions.forEach(d -> items.add(new ActivityEventItem("DECISION", "Decision [" + d.getStatus() + "]: " + d.getTitle(), names.getOrDefault(d.getOwnerId(), "Member"), d.getDecidedAt())));
        comments.stream().filter(c -> !c.isHidden()).forEach(c -> items.add(new ActivityEventItem("DISCUSSION", "Posted a workspace update", names.getOrDefault(c.getAuthorId(), "Member"), c.getCreatedAt())));

        items.sort(Comparator.comparing(ActivityEventItem::timestamp).reversed());
        return items.stream().limit(40).toList();
    }

    private CommentResponse createCommentInternal(UUID workspaceId, UUID taskId, UUID authorId, CreateCommentRequest req) {
        if (req.parentCommentId() != null) {
            TaskComment parent = commentRepository.findById(req.parentCommentId())
                .orElseThrow(() -> new ResourceNotFoundException("Parent comment not found."));
            if (!parent.getWorkspaceId().equals(workspaceId)) {
                throw new BadRequestException("Parent comment belongs to a different workspace.");
            }
        }
        TaskComment comment = new TaskComment(
            UUID.randomUUID(), workspaceId, taskId, authorId, req.parentCommentId(), req.content().trim()
        );
        commentRepository.save(comment);

        UserProfile author = profileRepository.findById(authorId).orElse(null);
        String authorName = author != null ? author.getDisplayName() : "Teammate";

        Matcher matcher = MENTION_PATTERN.matcher(comment.getContent());
        Set<String> mentionedUsernames = new java.util.HashSet<>();
        while (matcher.find()) {
            mentionedUsernames.add(matcher.group(1));
        }
        for (String uname : mentionedUsernames) {
            profileRepository.findByUsername(uname).ifPresent(target -> {
                if (!target.getUserId().equals(authorId)) {
                    notificationService.notifyUser(
                        target.getUserId(),
                        "WORKSPACE_ACTIVITY",
                        authorName + " mentioned you",
                        comment.getContent().length() > 140 ? comment.getContent().substring(0, 140) + "..." : comment.getContent(),
                        "/workspaces/" + workspaceId + "?tab=" + (taskId != null ? "plan" : "discussion"),
                        Map.of("workspaceId", workspaceId.toString(), "commentId", comment.getId().toString())
                    );
                }
            });
        }

        CommentResponse dto = new CommentResponse(
            comment.getId(),
            workspaceId,
            taskId,
            comment.getParentCommentId(),
            authorId,
            author != null ? author.getUsername() : "member",
            authorName,
            comment.getContent(),
            comment.isHidden(),
            comment.getCreatedAt()
        );
        broadcastWorkspaceEvent(workspaceId, "COMMENT_POSTED", Map.of("commentId", comment.getId(), "taskId", taskId != null ? taskId : ""));
        return dto;
    }

    private List<CommentResponse> mapComments(List<TaskComment> comments) {
        if (comments.isEmpty()) return List.of();
        Map<UUID, UserProfile> profiles = profileRepository.findByUserIdIn(
            comments.stream().map(TaskComment::getAuthorId).distinct().toList()
        ).stream().collect(Collectors.toMap(UserProfile::getUserId, Function.identity()));

        return comments.stream().map(c -> {
            UserProfile p = profiles.get(c.getAuthorId());
            return new CommentResponse(
                c.getId(),
                c.getWorkspaceId(),
                c.getTaskId(),
                c.getParentCommentId(),
                c.getAuthorId(),
                p != null ? p.getUsername() : "member",
                p != null ? p.getDisplayName() : "Member",
                c.isHidden() ? "[Content hidden by moderation]" : c.getContent(),
                c.isHidden(),
                c.getCreatedAt()
            );
        }).toList();
    }

    private List<MilestoneResponse> buildMilestoneResponses(List<Milestone> milestones, List<Task> tasks) {
        Map<UUID, List<Task>> tasksByMs = tasks.stream()
            .filter(t -> t.getMilestoneId() != null)
            .collect(Collectors.groupingBy(Task::getMilestoneId));
        return milestones.stream().map(m -> {
            List<Task> list = tasksByMs.getOrDefault(m.getId(), List.of());
            long total = list.size();
            long cancelled = list.stream().filter(t -> "CANCELLED".equals(t.getStatus())).count();
            long active = total - cancelled;
            long done = list.stream().filter(t -> "DONE".equals(t.getStatus())).count();
            int pct = active == 0 ? 0 : (int) Math.round((done * 100.0) / active);
            return new MilestoneResponse(
                m.getId(), m.getWorkspaceId(), m.getTitle(), m.getDescription(), m.getDueAt(),
                m.getStatus(), m.getSortOrder(), total, active, done, cancelled, pct, m.getCreatedAt(), m.getUpdatedAt()
            );
        }).toList();
    }

    private List<TaskResponse> mapTaskResponses(UUID workspaceId, List<Task> tasks) {
        if (tasks.isEmpty()) return List.of();
        Map<UUID, Milestone> msMap = milestoneRepository.findByWorkspaceIdOrderBySortOrderAscCreatedAtAsc(workspaceId)
            .stream().collect(Collectors.toMap(Milestone::getId, Function.identity()));
        List<UUID> assigneeIds = tasks.stream().map(Task::getAssigneeId).filter(Objects::nonNull).distinct().toList();
        Map<UUID, UserProfile> profiles = assigneeIds.isEmpty() ? Map.of() :
            profileRepository.findByUserIdIn(assigneeIds).stream().collect(Collectors.toMap(UserProfile::getUserId, Function.identity()));

        return tasks.stream().map(t -> {
            Milestone ms = t.getMilestoneId() != null ? msMap.get(t.getMilestoneId()) : null;
            UserProfile p = t.getAssigneeId() != null ? profiles.get(t.getAssigneeId()) : null;
            return new TaskResponse(
                t.getId(), t.getWorkspaceId(), t.getMilestoneId(), ms != null ? ms.getTitle() : null,
                t.getTitle(), t.getDescription(), t.getStatus(), t.getPriority(),
                t.getAssigneeId(), p != null ? p.getUsername() : null, p != null ? p.getDisplayName() : null,
                t.getDueAt(), t.getLabels(), t.getCreatedBy(), t.getVersion(), t.getCreatedAt(), t.getUpdatedAt()
            );
        }).toList();
    }

    private void requireTeamMember(UUID teamId, UUID userId) {
        if (teamMemberRepository.findByTeamIdAndUserIdAndStatus(teamId, userId, "ACTIVE").isEmpty()) {
            throw new BadRequestException("INVALID_ASSIGNEE", "Assignee must be an active member of this workspace team.");
        }
    }

    private void recordTaskChange(UUID taskId, UUID actorId, String field, String oldVal, String newVal) {
        taskHistoryRepository.save(new TaskHistory(UUID.randomUUID(), taskId, actorId, field, oldVal, newVal));
    }

    private void broadcastWorkspaceEvent(UUID workspaceId, String type, Map<String, Object> data) {
        try {
            messagingTemplate.convertAndSend(
                "/topic/workspaces/" + workspaceId,
                (Object) Map.of("type", type, "workspaceId", workspaceId.toString(), "data", data, "timestamp", Instant.now().toString())
            );
        } catch (Exception ignored) {
            // Live WebSocket broadcast must never break transactional persistence
        }
    }

    private String str(Object o) {
        return o != null ? o.toString() : null;
    }

    private String trimOrNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
