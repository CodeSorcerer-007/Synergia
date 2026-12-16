package com.synergia.platform.application.api;

import com.synergia.platform.application.api.ApplicationDtos.*;
import com.synergia.platform.application.service.ApplicationService;
import com.synergia.platform.common.pagination.PageResponse;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @PostMapping("/challenges/{challengeId}/applications")
    public ResponseEntity<ApplicationResponse> submit(
        @PathVariable UUID challengeId,
        @Valid @RequestBody SubmitApplicationRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(applicationService.submit(challengeId, user.userId(), req));
    }

    @GetMapping("/users/me/applications")
    public List<ApplicationResponse> myApplications() {
        var user = SynergiaUserPrincipal.currentRequired();
        return applicationService.listMine(user.userId());
    }

    @GetMapping("/challenges/{challengeId}/applications")
    public PageResponse<ApplicationResponse> listForChallenge(
        @PathVariable UUID challengeId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return applicationService.listForChallenge(challengeId, user, page, size);
    }

    @GetMapping("/applications/{applicationId}")
    public ApplicationResponse getById(@PathVariable UUID applicationId) {
        var user = SynergiaUserPrincipal.currentRequired();
        return applicationService.getById(applicationId, user);
    }

    @PostMapping("/applications/{applicationId}/shortlist")
    public ApplicationResponse shortlist(
        @PathVariable UUID applicationId,
        @Valid @RequestBody(required = false) ReviewDecisionRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return applicationService.shortlist(applicationId, user, req);
    }

    @PostMapping("/applications/{applicationId}/request-clarification")
    public ApplicationResponse requestClarification(
        @PathVariable UUID applicationId,
        @Valid @RequestBody ClarificationRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return applicationService.requestClarification(applicationId, user, req);
    }

    @PostMapping("/applications/{applicationId}/respond-clarification")
    public ApplicationResponse respondClarification(
        @PathVariable UUID applicationId,
        @Valid @RequestBody ClarificationResponseRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return applicationService.respondClarification(applicationId, user.userId(), req);
    }

    @PostMapping("/applications/{applicationId}/accept")
    public ApplicationResponse accept(
        @PathVariable UUID applicationId,
        @Valid @RequestBody(required = false) ReviewDecisionRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return applicationService.accept(applicationId, user, req);
    }

    @PostMapping("/applications/{applicationId}/reject")
    public ApplicationResponse reject(
        @PathVariable UUID applicationId,
        @Valid @RequestBody(required = false) ReviewDecisionRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return applicationService.reject(applicationId, user, req);
    }

    @PostMapping("/applications/{applicationId}/withdraw")
    public ApplicationResponse withdraw(@PathVariable UUID applicationId) {
        var user = SynergiaUserPrincipal.currentRequired();
        return applicationService.withdraw(applicationId, user.userId());
    }
}
