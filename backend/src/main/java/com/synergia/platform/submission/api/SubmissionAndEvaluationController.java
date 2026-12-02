package com.synergia.platform.submission.api;

import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.submission.api.DeliveryDtos.*;
import com.synergia.platform.submission.service.SubmissionAndEvaluationService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class SubmissionAndEvaluationController {

    private final SubmissionAndEvaluationService service;

    public SubmissionAndEvaluationController(SubmissionAndEvaluationService service) {
        this.service = service;
    }

    @PostMapping("/workspaces/{workspaceId}/submissions")
    public ResponseEntity<SubmissionResponse> createSubmission(
        @PathVariable UUID workspaceId,
        @Valid @RequestBody CreateSubmissionRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.createSubmission(workspaceId, SynergiaUserPrincipal.currentRequired(), req));
    }

    @GetMapping("/workspaces/{workspaceId}/submissions")
    public List<SubmissionResponse> listSubmissions(@PathVariable UUID workspaceId) {
        return service.listForWorkspace(workspaceId, SynergiaUserPrincipal.currentRequired());
    }

    @GetMapping("/submissions/{submissionId}")
    public SubmissionResponse getSubmission(@PathVariable UUID submissionId) {
        return service.getSubmission(submissionId, SynergiaUserPrincipal.currentRequired());
    }

    @PostMapping("/challenges/{challengeId}/evaluators")
    public ResponseEntity<EvaluatorAssignmentResponse> assignEvaluator(
        @PathVariable UUID challengeId,
        @Valid @RequestBody AssignEvaluatorRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.assignEvaluator(challengeId, SynergiaUserPrincipal.currentRequired(), req));
    }

    @GetMapping("/challenges/{challengeId}/evaluators")
    public List<EvaluatorAssignmentResponse> listEvaluators(@PathVariable UUID challengeId) {
        return service.listEvaluators(challengeId, SynergiaUserPrincipal.currentRequired());
    }

    @PostMapping("/submissions/{submissionId}/evaluate")
    public ResponseEntity<EvaluationDto> evaluate(
        @PathVariable UUID submissionId,
        @Valid @RequestBody SubmitEvaluationRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.evaluateSubmission(submissionId, SynergiaUserPrincipal.currentRequired(), req));
    }

    @PostMapping("/submissions/{submissionId}/request-revision")
    public SubmissionResponse requestRevision(
        @PathVariable UUID submissionId,
        @Valid @RequestBody RequestRevisionRequest req
    ) {
        return service.requestRevision(submissionId, SynergiaUserPrincipal.currentRequired(), req);
    }

    @PostMapping("/submissions/{submissionId}/finalize")
    public SubmissionResponse finalizeSubmission(
        @PathVariable UUID submissionId,
        @Valid @RequestBody FinalizeSubmissionRequest req
    ) {
        return service.finalizeSubmission(submissionId, SynergiaUserPrincipal.currentRequired(), req);
    }
}
