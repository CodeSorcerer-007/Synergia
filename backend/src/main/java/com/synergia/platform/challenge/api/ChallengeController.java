package com.synergia.platform.challenge.api;

import com.synergia.platform.challenge.api.ChallengeDtos.*;
import com.synergia.platform.challenge.service.ChallengeService;
import com.synergia.platform.common.pagination.PageResponse;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class ChallengeController {

    private final ChallengeService challengeService;

    public ChallengeController(ChallengeService challengeService) {
        this.challengeService = challengeService;
    }

    @PostMapping("/challenges")
    public ResponseEntity<ChallengeDetailResponse> create(@Valid @RequestBody CreateChallengeRequest req) {
        var user = SynergiaUserPrincipal.currentRequired();
        return ResponseEntity.status(HttpStatus.CREATED).body(challengeService.create(user.userId(), req));
    }

    @GetMapping("/challenges")
    public PageResponse<ChallengeCardResponse> search(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) String category,
        @RequestParam(required = false) String skill,
        @RequestParam(required = false) String difficulty,
        @RequestParam(required = false) String participationMode,
        @RequestParam(required = false) Boolean hasReward,
        @RequestParam(required = false) String status,
        @RequestParam(required = false) UUID orgId,
        @RequestParam(defaultValue = "newest") String sort,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "12") int size
    ) {
        return challengeService.searchPublic(q, category, skill, difficulty, participationMode, hasReward, status, orgId, sort, page, size);
    }

    @GetMapping("/challenges/{challengeId}")
    public ChallengeDetailResponse getById(@PathVariable UUID challengeId) {
        return challengeService.getById(challengeId, SynergiaUserPrincipal.currentOptional());
    }

    @GetMapping("/challenges/by-slug/{slug}")
    public ChallengeDetailResponse getBySlug(@PathVariable String slug) {
        return challengeService.getBySlug(slug, SynergiaUserPrincipal.currentOptional());
    }

    @GetMapping("/organizations/{organizationId}/challenges")
    public List<ChallengeCardResponse> listByOrg(@PathVariable UUID organizationId) {
        return challengeService.listForOrganization(organizationId, SynergiaUserPrincipal.currentOptional());
    }

    @PatchMapping("/challenges/{challengeId}")
    public ChallengeDetailResponse update(
        @PathVariable UUID challengeId,
        @Valid @RequestBody UpdateChallengeRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return challengeService.update(challengeId, user.userId(), req);
    }

    @PostMapping("/challenges/{challengeId}/publish")
    public ChallengeDetailResponse publish(
        @PathVariable UUID challengeId,
        @Valid @RequestBody(required = false) ChallengeStatusActionRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return challengeService.publish(challengeId, user, req);
    }

    @PostMapping("/challenges/{challengeId}/pause")
    public ChallengeDetailResponse pause(
        @PathVariable UUID challengeId,
        @Valid @RequestBody(required = false) ChallengeStatusActionRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return challengeService.pause(challengeId, user, req);
    }

    @PostMapping("/challenges/{challengeId}/close")
    public ChallengeDetailResponse close(
        @PathVariable UUID challengeId,
        @Valid @RequestBody(required = false) ChallengeStatusActionRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return challengeService.close(challengeId, user, req);
    }

    @PostMapping("/challenges/{challengeId}/archive")
    public ChallengeDetailResponse archive(@PathVariable UUID challengeId) {
        var user = SynergiaUserPrincipal.currentRequired();
        return challengeService.archive(challengeId, user);
    }

    @PostMapping("/challenges/{challengeId}/reopen-draft")
    public ChallengeDetailResponse reopenDraft(@PathVariable UUID challengeId) {
        var user = SynergiaUserPrincipal.currentRequired();
        return challengeService.reopenDraftFromRejected(challengeId, user);
    }
}
