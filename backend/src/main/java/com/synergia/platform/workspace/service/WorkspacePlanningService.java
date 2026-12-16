package com.synergia.platform.workspace.service;

import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ConflictException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.milestone.domain.Milestone;
import com.synergia.platform.milestone.repository.MilestoneRepository;
import com.synergia.platform.notification.service.NotificationService;
import com.synergia.platform.task.domain.Task;
import com.synergia.platform.task.domain.TaskHistory;
import com.synergia.platform.task.repository.TaskHistoryRepository;
import com.synergia.platform.task.repository.TaskRepository;
import com.synergia.platform.team.repository.TeamMemberRepository;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.workspace.api.WorkspaceDtos.*;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkspacePlanningService {

    private final WorkspaceAccessGuard accessGuard;
    private final TeamMemberRepository teamMemberRepository;
    private final MilestoneRepository milestoneRepository;
    private final TaskRepository taskRepository;
    private final TaskHistoryRepository taskHistoryRepository;
    private final UserProfileRepository profileRepository;
    private final NotificationService notificationService;
    private final WorkspaceEventPublisher eventPublisher;

    public WorkspacePlanningService(
        WorkspaceAccessGuard accessGuard,
        TeamMemberRepository teamMemberRepository,
        MilestoneRepository milestoneRepository,
        TaskRepository taskRepository,
        TaskHistoryRepository taskHistoryRepository,
        UserProfileRepository profileRepository,
        NotificationService notificationService,
        WorkspaceEventPublisher eventPublisher
    ) {
        this.accessGuard = accessGuard;
        this.teamMemberRepository = teamMemberRepository;
        this.milestoneRepository = milestoneRepository;
        this.taskRepository = taskRepository;
        this.taskHistoryRepository = taskHistoryRepository;
        this.profileRepository = profileRepository;
        this.notificationService = notificationService;
        this.eventPublisher = eventPublisher;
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
        eventPublisher.broadcast(workspaceId, "MILESTONE_CREATED", Map.of("milestoneId", ms.getId()));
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
        eventPublisher.broadcast(ms.getWorkspaceId(), "MILESTONE_UPDATED", Map.of("milestoneId", milestoneId));
        return buildMilestoneResponses(List.of(ms), tasks).getFirst();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> listTasks(UUID workspaceId, SynergiaUserPrincipal actor) {
        var ctx = accessGuard.requireReadAccess(workspaceId, actor);
        boolean maskBlind = ctx.challenge().isBlindEvaluation() && ctx.isEvaluator();
        List<Task> tasks = taskRepository.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);
        return mapTaskResponses(workspaceId, tasks, maskBlind);
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> listMyAssignedTasks(UUID userId) {
        List<Task> tasks = taskRepository.findByAssigneeIdAndStatusNotInOrderByDueAtAsc(
            userId, List.of("DONE", "CANCELLED")
        );
        if (tasks.isEmpty()) return List.of();
        SynergiaUserPrincipal principal = new SynergiaUserPrincipal(userId, "", "USER");
        java.util.Set<UUID> accessibleWorkspaceIds = tasks.stream()
            .map(t -> t.getWorkspaceId())
            .distinct()
            .filter(wsId -> accessGuard.hasReadAccess(wsId, principal))
            .collect(Collectors.toSet());
        List<Task> visibleTasks = tasks.stream()
            .filter(t -> accessibleWorkspaceIds.contains(t.getWorkspaceId()))
            .toList();
        if (visibleTasks.isEmpty()) return List.of();
        Map<UUID, Milestone> msMap = milestoneRepository.findAllById(
            visibleTasks.stream().map(t -> t.getMilestoneId()).filter(Objects::nonNull).distinct().toList()
        ).stream().collect(Collectors.toMap(m -> m.getId(), Function.identity()));
        UserProfile me = profileRepository.findById(userId).orElse(null);

        return visibleTasks.stream().map(t -> new TaskResponse(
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
        eventPublisher.broadcast(workspaceId, "TASK_CREATED", Map.of("taskId", task.getId()));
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
            task.setLabels(req.labels().stream().map(l -> l.trim()).distinct().toList());
        }

        taskRepository.saveAndFlush(task);
        eventPublisher.broadcast(task.getWorkspaceId(), "TASK_UPDATED", Map.of("taskId", task.getId(), "status", task.getStatus()));
        return mapTaskResponses(task.getWorkspaceId(), List.of(task)).getFirst();
    }

    @Transactional(readOnly = true)
    public List<TaskHistoryResponse> getTaskHistory(UUID taskId, SynergiaUserPrincipal actor) {
        Task task = taskRepository.findById(taskId)
            .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
        var ctx = accessGuard.requireReadAccess(task.getWorkspaceId(), actor);
        boolean maskBlind = ctx.challenge().isBlindEvaluation() && ctx.isEvaluator();
        List<TaskHistory> history = taskHistoryRepository.findByTaskIdOrderByCreatedAtDesc(taskId);
        Map<UUID, UserProfile> profiles = (history.isEmpty() || maskBlind) ? Map.of() :
            profileRepository.findByUserIdIn(history.stream().map(h -> h.getActorId()).distinct().toList())
                .stream().collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));
        return history.stream().map(h -> new TaskHistoryResponse(
            h.getId(),
            maskBlind ? null : h.getActorId(),
            maskBlind ? "Team Participant" : (profiles.containsKey(h.getActorId()) ? profiles.get(h.getActorId()).getDisplayName() : "Member"),
            h.getFieldName(),
            maskBlind && "assignee".equals(h.getFieldName()) ? null : h.getOldValue(),
            maskBlind && "assignee".equals(h.getFieldName()) ? null : h.getNewValue(),
            h.getCreatedAt()
        )).toList();
    }

    public List<MilestoneResponse> buildMilestoneResponses(List<Milestone> milestones, List<Task> tasks) {
        Map<UUID, List<Task>> tasksByMs = tasks.stream()
            .filter(t -> t.getMilestoneId() != null)
            .collect(Collectors.groupingBy(t -> t.getMilestoneId()));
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
        return mapTaskResponses(workspaceId, tasks, false);
    }

    private List<TaskResponse> mapTaskResponses(UUID workspaceId, List<Task> tasks, boolean maskBlind) {
        if (tasks.isEmpty()) return List.of();
        Map<UUID, Milestone> msMap = milestoneRepository.findByWorkspaceIdOrderBySortOrderAscCreatedAtAsc(workspaceId)
            .stream().collect(Collectors.toMap(m -> m.getId(), Function.identity()));
        List<UUID> assigneeIds = maskBlind ? List.of() :
            tasks.stream().map(t -> t.getAssigneeId()).filter(Objects::nonNull).distinct().toList();
        Map<UUID, UserProfile> profiles = assigneeIds.isEmpty() ? Map.of() :
            profileRepository.findByUserIdIn(assigneeIds).stream().collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));

        return tasks.stream().map(t -> {
            Milestone ms = t.getMilestoneId() != null ? msMap.get(t.getMilestoneId()) : null;
            UserProfile p = (!maskBlind && t.getAssigneeId() != null) ? profiles.get(t.getAssigneeId()) : null;
            return new TaskResponse(
                t.getId(), t.getWorkspaceId(), t.getMilestoneId(), ms != null ? ms.getTitle() : null,
                t.getTitle(), t.getDescription(), t.getStatus(), t.getPriority(),
                maskBlind ? null : t.getAssigneeId(),
                maskBlind ? (t.getAssigneeId() != null ? "anonymous-contributor" : null) : (p != null ? p.getUsername() : null),
                maskBlind ? (t.getAssigneeId() != null ? "Team Participant" : null) : (p != null ? p.getDisplayName() : null),
                t.getDueAt(), t.getLabels(), maskBlind ? null : t.getCreatedBy(), t.getVersion(), t.getCreatedAt(), t.getUpdatedAt()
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

    private String str(Object o) {
        return o != null ? o.toString() : null;
    }

    private String trimOrNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
