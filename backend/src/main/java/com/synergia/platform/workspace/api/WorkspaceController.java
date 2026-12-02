package com.synergia.platform.workspace.api;

import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.workspace.api.WorkspaceDtos.*;
import com.synergia.platform.workspace.service.WorkspaceCollaborationService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class WorkspaceController {

    private final WorkspaceCollaborationService service;

    public WorkspaceController(WorkspaceCollaborationService service) {
        this.service = service;
    }

    @GetMapping("/users/me/workspaces")
    public List<MyWorkspaceSummaryResponse> myWorkspaces() {
        return service.listMyWorkspaces(SynergiaUserPrincipal.currentRequired().userId());
    }

    @GetMapping("/users/me/tasks")
    public List<TaskResponse> myTasks() {
        return service.listMyAssignedTasks(SynergiaUserPrincipal.currentRequired().userId());
    }

    @GetMapping("/workspaces/{workspaceId}")
    public WorkspaceOverviewResponse getOverview(@PathVariable UUID workspaceId) {
        return service.getOverview(workspaceId, SynergiaUserPrincipal.currentRequired());
    }

    @GetMapping("/workspaces/{workspaceId}/activity")
    public List<ActivityEventItem> getActivity(@PathVariable UUID workspaceId) {
        return service.getWorkspaceActivity(workspaceId, SynergiaUserPrincipal.currentRequired());
    }

    @GetMapping("/workspaces/{workspaceId}/milestones")
    public List<MilestoneResponse> listMilestones(@PathVariable UUID workspaceId) {
        return service.listMilestones(workspaceId, SynergiaUserPrincipal.currentRequired());
    }

    @PostMapping("/workspaces/{workspaceId}/milestones")
    public ResponseEntity<MilestoneResponse> createMilestone(
        @PathVariable UUID workspaceId,
        @Valid @RequestBody CreateMilestoneRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.createMilestone(workspaceId, SynergiaUserPrincipal.currentRequired(), req));
    }

    @PatchMapping("/milestones/{milestoneId}")
    public MilestoneResponse updateMilestone(
        @PathVariable UUID milestoneId,
        @Valid @RequestBody UpdateMilestoneRequest req
    ) {
        return service.updateMilestone(milestoneId, SynergiaUserPrincipal.currentRequired(), req);
    }

    @GetMapping("/workspaces/{workspaceId}/tasks")
    public List<TaskResponse> listTasks(@PathVariable UUID workspaceId) {
        return service.listTasks(workspaceId, SynergiaUserPrincipal.currentRequired());
    }

    @PostMapping("/workspaces/{workspaceId}/tasks")
    public ResponseEntity<TaskResponse> createTaskInWorkspace(
        @PathVariable UUID workspaceId,
        @Valid @RequestBody CreateTaskRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.createTask(workspaceId, SynergiaUserPrincipal.currentRequired(), req));
    }

    @PostMapping("/milestones/{milestoneId}/tasks")
    public ResponseEntity<TaskResponse> createTaskInMilestone(
        @PathVariable UUID milestoneId,
        @Valid @RequestBody CreateTaskRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.createTaskInMilestone(milestoneId, SynergiaUserPrincipal.currentRequired(), req));
    }

    @PatchMapping("/tasks/{taskId}")
    public TaskResponse updateTask(
        @PathVariable UUID taskId,
        @Valid @RequestBody UpdateTaskRequest req
    ) {
        return service.updateTask(taskId, SynergiaUserPrincipal.currentRequired(), req);
    }

    @GetMapping("/tasks/{taskId}/history")
    public List<TaskHistoryResponse> getTaskHistory(@PathVariable UUID taskId) {
        return service.getTaskHistory(taskId, SynergiaUserPrincipal.currentRequired());
    }

    @GetMapping("/tasks/{taskId}/comments")
    public List<CommentResponse> listTaskComments(@PathVariable UUID taskId) {
        return service.listTaskComments(taskId, SynergiaUserPrincipal.currentRequired());
    }

    @PostMapping("/tasks/{taskId}/comments")
    public ResponseEntity<CommentResponse> postTaskComment(
        @PathVariable UUID taskId,
        @Valid @RequestBody CreateCommentRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.postTaskComment(taskId, SynergiaUserPrincipal.currentRequired(), req));
    }

    @GetMapping("/workspaces/{workspaceId}/discussions")
    public List<CommentResponse> listDiscussions(@PathVariable UUID workspaceId) {
        return service.listWorkspaceDiscussions(workspaceId, SynergiaUserPrincipal.currentRequired());
    }

    @PostMapping("/workspaces/{workspaceId}/discussions")
    public ResponseEntity<CommentResponse> postDiscussion(
        @PathVariable UUID workspaceId,
        @Valid @RequestBody CreateCommentRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.postWorkspaceDiscussion(workspaceId, SynergiaUserPrincipal.currentRequired(), req));
    }

    @GetMapping("/workspaces/{workspaceId}/research-items")
    public List<ResearchItemResponse> listResearch(@PathVariable UUID workspaceId) {
        return service.listResearch(workspaceId, SynergiaUserPrincipal.currentRequired());
    }

    @PostMapping("/workspaces/{workspaceId}/research-items")
    public ResponseEntity<ResearchItemResponse> addResearch(
        @PathVariable UUID workspaceId,
        @Valid @RequestBody CreateResearchItemRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.addResearchItem(workspaceId, SynergiaUserPrincipal.currentRequired(), req));
    }

    @GetMapping("/workspaces/{workspaceId}/decisions")
    public List<DecisionRecordResponse> listDecisions(@PathVariable UUID workspaceId) {
        return service.listDecisions(workspaceId, SynergiaUserPrincipal.currentRequired());
    }

    @PostMapping("/workspaces/{workspaceId}/decisions")
    public ResponseEntity<DecisionRecordResponse> addDecision(
        @PathVariable UUID workspaceId,
        @Valid @RequestBody CreateDecisionRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.addDecision(workspaceId, SynergiaUserPrincipal.currentRequired(), req));
    }
}
