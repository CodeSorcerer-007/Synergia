package com.synergia.platform.impact.api;

import com.synergia.platform.common.pagination.PageResponse;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.impact.api.SolutionDtos.*;
import com.synergia.platform.impact.service.SolutionService;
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
public class SolutionController {

    private final SolutionService solutionService;

    public SolutionController(SolutionService solutionService) {
        this.solutionService = solutionService;
    }

    @PostMapping("/workspaces/{workspaceId}/complete-solution")
    public ResponseEntity<SolutionDetailResponse> completeSolution(
        @PathVariable UUID workspaceId,
        @Valid @RequestBody CompleteSolutionRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(solutionService.completeSolution(workspaceId, SynergiaUserPrincipal.currentRequired(), req));
    }

    @GetMapping("/workspaces/{workspaceId}/solution")
    public SolutionDetailResponse getWorkspaceSolution(@PathVariable UUID workspaceId) {
        return solutionService.getByWorkspace(workspaceId, SynergiaUserPrincipal.currentRequired());
    }

    @PostMapping("/solutions/{solutionId}/confirm")
    public SolutionDetailResponse confirmSolution(
        @PathVariable UUID solutionId,
        @Valid @RequestBody(required = false) ConfirmSolutionRequest req
    ) {
        return solutionService.confirmSolution(solutionId, SynergiaUserPrincipal.currentRequired(), req);
    }

    @PostMapping("/solutions/{solutionId}/metrics")
    public ResponseEntity<ImpactMetricDto> addMetric(
        @PathVariable UUID solutionId,
        @Valid @RequestBody ImpactMetricInput req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(solutionService.addImpactMetric(solutionId, SynergiaUserPrincipal.currentRequired(), req));
    }

    @GetMapping("/solutions")
    public PageResponse<SolutionSummaryResponse> listPublic(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) String verificationStatus,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "12") int size
    ) {
        return solutionService.listPublic(q, verificationStatus, page, size);
    }

    @GetMapping("/solutions/{solutionId}")
    public SolutionDetailResponse getById(@PathVariable UUID solutionId) {
        return solutionService.getDetail(solutionId, SynergiaUserPrincipal.currentOptional());
    }

    @GetMapping("/solutions/by-slug/{slug}")
    public SolutionDetailResponse getBySlug(@PathVariable String slug) {
        return solutionService.getDetailBySlug(slug, SynergiaUserPrincipal.currentOptional());
    }

    @GetMapping("/users/{username}/contributions")
    public List<ContributionResponse> listUserContributions(@PathVariable String username) {
        return solutionService.listContributionsForUsername(username, SynergiaUserPrincipal.currentOptional());
    }

    @PostMapping("/contributions/{contributionId}/dispute")
    public ContributionResponse disputeContribution(
        @PathVariable UUID contributionId,
        @Valid @RequestBody DisputeContributionRequest req
    ) {
        return solutionService.disputeContribution(contributionId, SynergiaUserPrincipal.currentRequired(), req);
    }
}
