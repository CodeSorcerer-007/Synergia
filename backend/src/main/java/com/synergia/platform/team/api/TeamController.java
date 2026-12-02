package com.synergia.platform.team.api;

import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.team.api.TeamDtos.*;
import com.synergia.platform.team.service.MatchingService;
import com.synergia.platform.team.service.TeamService;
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
public class TeamController {

    private final TeamService teamService;
    private final MatchingService matchingService;

    public TeamController(TeamService teamService, MatchingService matchingService) {
        this.teamService = teamService;
        this.matchingService = matchingService;
    }

    @PostMapping("/teams")
    public ResponseEntity<TeamResponse> createTeam(@Valid @RequestBody CreateTeamRequest req) {
        var user = SynergiaUserPrincipal.currentRequired();
        return ResponseEntity.status(HttpStatus.CREATED).body(teamService.createTeam(user.userId(), req));
    }

    @GetMapping("/teams/{teamId}")
    public TeamResponse getTeam(@PathVariable UUID teamId) {
        var user = SynergiaUserPrincipal.currentRequired();
        return teamService.getTeam(teamId, user.userId());
    }

    @GetMapping("/challenges/{challengeId}/teams")
    public List<TeamResponse> listTeamsForChallenge(@PathVariable UUID challengeId) {
        var user = SynergiaUserPrincipal.currentRequired();
        return teamService.listTeamsForChallenge(challengeId, user.userId());
    }

    @PostMapping("/teams/{teamId}/invitations")
    public ResponseEntity<TeamInvitationResponse> invite(
        @PathVariable UUID teamId,
        @Valid @RequestBody TeamInvitationRequest req
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return ResponseEntity.status(HttpStatus.CREATED).body(teamService.inviteToTeam(teamId, user.userId(), req));
    }

    @PostMapping("/teams/{teamId}/invitations/{invitationId}/accept")
    public TeamResponse acceptInvitation(@PathVariable UUID teamId, @PathVariable UUID invitationId) {
        var user = SynergiaUserPrincipal.currentRequired();
        return teamService.acceptInvitation(teamId, invitationId, user.userId());
    }

    @PostMapping("/teams/join-by-code")
    public TeamResponse joinByCode(@RequestParam String code) {
        var user = SynergiaUserPrincipal.currentRequired();
        return teamService.joinByInviteCode(code, user.userId());
    }

    @PatchMapping("/teams/{teamId}/members/{userId}")
    public TeamMemberResponse updateMember(
        @PathVariable UUID teamId,
        @PathVariable UUID userId,
        @Valid @RequestBody UpdateTeamMemberRequest req
    ) {
        var actor = SynergiaUserPrincipal.currentRequired();
        return teamService.updateMember(teamId, userId, actor.userId(), req);
    }

    @GetMapping("/users/me/team-invitations")
    public List<TeamInvitationResponse> myTeamInvitations() {
        var user = SynergiaUserPrincipal.currentRequired();
        return teamService.listPendingTeamInvitations(user.userId());
    }

    @GetMapping("/users/me/recommendations")
    public List<ChallengeRecommendationResponse> myRecommendations() {
        var user = SynergiaUserPrincipal.currentRequired();
        return matchingService.recommendChallengesForBuilder(user.userId());
    }

    @GetMapping("/challenges/{challengeId}/recommended-builders")
    public List<BuilderRecommendationResponse> recommendedBuilders(@PathVariable UUID challengeId) {
        var user = SynergiaUserPrincipal.currentRequired();
        return matchingService.recommendBuildersForChallenge(challengeId, user.userId());
    }
}
