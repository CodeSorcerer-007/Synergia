package com.synergia.platform.workspace.service;

import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.discussion.domain.TaskComment;
import com.synergia.platform.discussion.repository.TaskCommentRepository;
import com.synergia.platform.notification.service.NotificationService;
import com.synergia.platform.task.domain.Task;
import com.synergia.platform.task.repository.TaskRepository;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.workspace.api.WorkspaceDtos.CommentResponse;
import com.synergia.platform.workspace.api.WorkspaceDtos.CreateCommentRequest;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkspaceDiscussionService {

    private static final Pattern MENTION_PATTERN = Pattern.compile("@([a-z0-9][a-z0-9\\-]{1,48})");

    private final WorkspaceAccessGuard accessGuard;
    private final TaskRepository taskRepository;
    private final TaskCommentRepository commentRepository;
    private final UserProfileRepository profileRepository;
    private final NotificationService notificationService;
    private final WorkspaceEventPublisher eventPublisher;

    public WorkspaceDiscussionService(
        WorkspaceAccessGuard accessGuard,
        TaskRepository taskRepository,
        TaskCommentRepository commentRepository,
        UserProfileRepository profileRepository,
        NotificationService notificationService,
        WorkspaceEventPublisher eventPublisher
    ) {
        this.accessGuard = accessGuard;
        this.taskRepository = taskRepository;
        this.commentRepository = commentRepository;
        this.profileRepository = profileRepository;
        this.notificationService = notificationService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> listWorkspaceDiscussions(UUID workspaceId, SynergiaUserPrincipal actor) {
        var ctx = accessGuard.requireReadAccess(workspaceId, actor);
        boolean maskBlind = ctx.challenge().isBlindEvaluation() && ctx.isEvaluator();
        return mapComments(commentRepository.findByWorkspaceIdAndTaskIdIsNullOrderByCreatedAtAsc(workspaceId), maskBlind);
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
        var ctx = accessGuard.requireReadAccess(task.getWorkspaceId(), actor);
        boolean maskBlind = ctx.challenge().isBlindEvaluation() && ctx.isEvaluator();
        return mapComments(commentRepository.findByTaskIdOrderByCreatedAtAsc(taskId), maskBlind);
    }

    @Transactional
    public CommentResponse postTaskComment(UUID taskId, SynergiaUserPrincipal actor, CreateCommentRequest req) {
        Task task = taskRepository.findById(taskId)
            .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
        accessGuard.requireCollaborationWrite(task.getWorkspaceId(), actor);
        return createCommentInternal(task.getWorkspaceId(), taskId, actor.userId(), req);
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
        Set<String> mentionedUsernames = new HashSet<>();
        while (matcher.find() && mentionedUsernames.size() < 15) {
            mentionedUsernames.add(matcher.group(1));
        }
        if (!mentionedUsernames.isEmpty()) {
            for (UserProfile target : profileRepository.findByUsernameIn(mentionedUsernames)) {
                if (!target.getUserId().equals(authorId)) {
                    SynergiaUserPrincipal targetPrincipal = new SynergiaUserPrincipal(target.getUserId(), "", "USER");
                    if (accessGuard.hasReadAccess(workspaceId, targetPrincipal)) {
                        notificationService.notifyUser(
                            target.getUserId(),
                            "WORKSPACE_ACTIVITY",
                            authorName + " mentioned you",
                            comment.getContent().length() > 140 ? comment.getContent().substring(0, 140) + "..." : comment.getContent(),
                            "/workspaces/" + workspaceId + "?tab=" + (taskId != null ? "plan" : "discussion"),
                            Map.of("workspaceId", workspaceId.toString(), "commentId", comment.getId().toString())
                        );
                    }
                }
            }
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
        eventPublisher.broadcast(workspaceId, "COMMENT_POSTED", Map.of("commentId", comment.getId(), "taskId", taskId != null ? taskId : ""));
        return dto;
    }

    private List<CommentResponse> mapComments(List<TaskComment> comments, boolean maskBlind) {
        if (comments.isEmpty()) return List.of();
        Map<UUID, UserProfile> profiles = maskBlind ? Map.of() :
            profileRepository.findByUserIdIn(
                comments.stream().map(c -> c.getAuthorId()).distinct().toList()
            ).stream().collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));

        return comments.stream().map(c -> {
            UserProfile p = maskBlind ? null : profiles.get(c.getAuthorId());
            return new CommentResponse(
                c.getId(),
                c.getWorkspaceId(),
                c.getTaskId(),
                c.getParentCommentId(),
                maskBlind ? null : c.getAuthorId(),
                maskBlind ? "anonymous-contributor" : (p != null ? p.getUsername() : "member"),
                maskBlind ? "Team Participant" : (p != null ? p.getDisplayName() : "Member"),
                c.isHidden() ? "[Content hidden by moderation]" : c.getContent(),
                c.isHidden(),
                c.getCreatedAt()
            );
        }).toList();
    }
}
