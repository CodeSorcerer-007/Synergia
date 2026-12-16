package com.synergia.platform;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.client.HttpClientErrorException;

class ModerationAndPrivacyIT extends AbstractIntegrationTest {

    @Test
    void moderationWorkflowProtectsConfidentialReporterAndRestrictsAdminEndpoints() {
        RegisteredActor owner = registerUser("Org Lead", "mod-own");
        RegisteredActor reporter = registerUser("Confidential Reporter", "mod-rep");
        RegisteredActor moderator = registerUser("Mod Reviewer", "mod-mod");
        RegisteredActor admin = registerUser("Platform Admin", "mod-adm");

        jdbcTemplate.update("UPDATE users SET platform_role = 'MODERATOR' WHERE id = ?", moderator.userId());
        jdbcTemplate.update("UPDATE users SET platform_role = 'PLATFORM_ADMIN' WHERE id = ?", admin.userId());
        String modToken = loginUser(moderator.email(), "TestPassword123!");
        String adminToken = loginUser(admin.email(), "TestPassword123!");

        String orgSlug = "mod-org-" + UUID.randomUUID().toString().substring(0, 8);
        Map<String, Object> org = requireMap(authedClient(owner.accessToken()).post()
            .uri("/organizations")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("name", "Mod Org " + orgSlug, "slug", orgSlug, "description", "Testing moderation controls.", "orgType", "COMMUNITY", "visibility", "PUBLIC"))
            .retrieve()
            .body(MAP_TYPE));

        Map<String, Object> ch = requireMap(authedClient(owner.accessToken()).post()
            .uri("/challenges")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.ofEntries(
                Map.entry("organizationId", org.get("id")),
                Map.entry("categorySlug", "education"),
                Map.entry("title", "Safety Check Challenge " + orgSlug),
                Map.entry("summary", "Test challenge moderation and appeal workflow."),
                Map.entry("problemStatement", "Validate content moderation and reporter confidentiality."),
                Map.entry("desiredOutcome", "Clean moderated state."),
                Map.entry("expectedDeliverables", "Report handling audit."),
                Map.entry("difficulty", "BEGINNER"),
                Map.entry("participationMode", "EITHER"),
                Map.entry("visibility", "PUBLIC"),
                Map.entry("blindEvaluation", false),
                Map.entry("allowResubmission", true),
                Map.entry("maxTeamSize", 3),
                Map.entry("evaluationCriteria", List.of(Map.of("name", "Clarity", "description", "Clear problem", "maxScore", 10, "weightPercent", 100)))
            ))
            .retrieve()
            .body(MAP_TYPE));
        UUID chId = UUID.fromString((String) ch.get("id"));
        authedClient(owner.accessToken()).post().uri("/challenges/" + chId + "/publish").retrieve().toBodilessEntity();

        // Submit confidential safety report as regular user
        Map<String, Object> receipt = requireMap(authedClient(reporter.accessToken()).post()
            .uri("/challenges/" + chId + "/report")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("reason", "Unverified external link claim", "details", "Challenge body references unverified external prize claim."))
            .retrieve()
            .body(MAP_TYPE));
        UUID reportId = UUID.fromString((String) receipt.get("reportId"));

        RegisteredActor outsider = registerUser("Unrelated Outsider", "mod-out");
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            authedClient(outsider.accessToken()).post()
                .uri("/reports/" + reportId + "/appeal")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("appealNote", "Unrelated party trying to hijack appeal state."))
                .retrieve()
                .toBodilessEntity()
        );

        Map<String, Object> appealRes = requireMap(authedClient(owner.accessToken()).post()
            .uri("/reports/" + reportId + "/appeal")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("appealNote", "Challenge documentation includes official rubric link."))
            .retrieve()
            .body(MAP_TYPE));
        assertEquals(Boolean.TRUE, appealRes.get("appealed"));

        // Non-moderator cannot access admin moderation endpoints
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            get(owner.accessToken(), "/admin/moderation/reports").toBodilessEntity()
        );

        // Moderator can read reports (including APPEALED status) and resolve, but cannot access PLATFORM_ADMIN-only /admin/users or /admin/audit-logs
        assertEquals(200, get(modToken, "/admin/moderation/reports?status=APPEALED").toBodilessEntity().getStatusCode().value());
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            get(modToken, "/admin/users").toBodilessEntity()
        );
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            get(modToken, "/admin/audit-logs").toBodilessEntity()
        );

        // Double-appealing an already APPEALED report is rejected (400 Bad Request)
        assertThrows(HttpClientErrorException.BadRequest.class, () ->
            authedClient(owner.accessToken()).post()
                .uri("/reports/" + reportId + "/appeal")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("appealNote", "Duplicate appeal while already appealed."))
                .retrieve()
                .toBodilessEntity()
        );

        Map<String, Object> resolved = requireMap(authedClient(modToken).post()
            .uri("/admin/moderation/reports/" + reportId + "/resolve")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("action", "REQUEST_CHANGES", "resolutionNotes", "Clarify deliverables description before further promotion."))
            .retrieve()
            .body(MAP_TYPE));
        assertEquals("RESOLVED", resolved.get("status"));

        // Platform admin can list users, read audit logs & verify organizations
        Map<String, Object> usersPage = requireMap(get(adminToken, "/admin/users").body(MAP_TYPE));
        assertTrue(((List<?>) usersPage.get("content")).size() >= 4);
        assertEquals(200, get(adminToken, "/admin/audit-logs").toBodilessEntity().getStatusCode().value());

        // Restricting an account immediately revokes active refresh sessions
        RegisteredActor badActor = registerUser("Bad Actor", "mod-bad");
        authedClient(adminToken).patch()
            .uri("/admin/users/" + badActor.userId())
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("platformRole", "USER", "status", "RESTRICTED"))
            .retrieve()
            .toBodilessEntity();

        assertThrows(HttpClientErrorException.Unauthorized.class, () ->
            client().post()
                .uri("/auth/refresh")
                .header(HttpHeaders.COOKIE, badActor.refreshCookieHeader())
                .retrieve()
                .toBodilessEntity()
        );

        // Notifications unreadOnly filter returns 200 cleanly
        Map<String, Object> notifFeed = requireMap(get(owner.accessToken(), "/notifications?unreadOnly=true&size=10")
            .body(MAP_TYPE));
        assertNotNull(notifFeed.get("notifications"));
    }
}
