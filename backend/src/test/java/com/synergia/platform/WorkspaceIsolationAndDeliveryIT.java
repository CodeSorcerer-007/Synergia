package com.synergia.platform;

import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;

class WorkspaceIsolationAndDeliveryIT extends AbstractIntegrationTest {

    @Test
    @SuppressWarnings("unchecked")
    void privateWorkspaceIsolationEvaluatorBoundariesUploadsAndImpactGraduationWork() {
        RegisteredActor owner = registerUser("Org Lead", "ws-own");
        RegisteredActor builder = registerUser("Team Lead", "ws-bld");
        RegisteredActor evaluator = registerUser("Assigned Evaluator", "ws-eval");
        RegisteredActor outsider = registerUser("Random Outsider", "ws-out");

        String slug = "ws-lab-" + UUID.randomUUID().toString().substring(0, 8);
        Map<String, Object> org = requireMap(authedClient(owner.accessToken()).post()
            .uri("/organizations")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("name", "WS Lab " + slug, "slug", slug, "description", "Testing workspace security boundaries.", "orgType", "CIVIC", "visibility", "PUBLIC"))
            .retrieve()
            .body(MAP_TYPE));
        UUID orgId = UUID.fromString((String) org.get("id"));

        Map<String, Object> ch = requireMap(authedClient(owner.accessToken()).post()
            .uri("/challenges")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.ofEntries(
                Map.entry("organizationId", orgId),
                Map.entry("categorySlug", "public-services"),
                Map.entry("title", "Blind Eval & Workspace Isolation " + slug),
                Map.entry("summary", "Ensure strict private workspace isolation and blind evaluation fairness."),
                Map.entry("problemStatement", "Private deliverables must stay confidential while rubric scoring stays fair."),
                Map.entry("desiredOutcome", "Verified delivery pipeline."),
                Map.entry("expectedDeliverables", "Submission archive and PDF report."),
                Map.entry("difficulty", "INTERMEDIATE"),
                Map.entry("participationMode", "TEAM"),
                Map.entry("visibility", "PUBLIC"),
                Map.entry("blindEvaluation", true),
                Map.entry("allowResubmission", true),
                Map.entry("maxTeamSize", 4),
                Map.entry("evaluationCriteria", List.of(
                    Map.of("name", "Security", "description", "Access isolation", "maxScore", 10, "weightPercent", 50),
                    Map.of("name", "Quality", "description", "Test coverage", "maxScore", 10, "weightPercent", 50)
                ))
            ))
            .retrieve()
            .body(MAP_TYPE));
        UUID challengeId = UUID.fromString((String) ch.get("id"));
        List<Map<String, Object>> criteria = (List<Map<String, Object>>) ch.get("evaluationCriteria");

        authedClient(owner.accessToken()).post().uri("/challenges/" + challengeId + "/publish").retrieve().toBodilessEntity();

        Map<String, Object> app = requireMap(authedClient(builder.accessToken()).post()
            .uri("/challenges/" + challengeId + "/applications")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of(
                "motivation", "Experienced in access control and delivery tooling for civic systems.",
                "proposedContribution", "Deliverable package & pilot documentation",
                "availabilityNote", "20 hrs/week"
            ))
            .retrieve()
            .body(MAP_TYPE));

        Map<String, Object> accepted = requireMap(authedClient(owner.accessToken()).post()
            .uri("/applications/" + app.get("id") + "/accept")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("createTeamName", "Secret Squad"))
            .retrieve()
            .body(MAP_TYPE));
        UUID workspaceId = UUID.fromString((String) accepted.get("assignedWorkspaceId"));

        // 1. Outsider is strictly blocked from private workspace endpoints (403 Forbidden)
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            get(outsider.accessToken(), "/workspaces/" + workspaceId).toBodilessEntity()
        );
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            get(outsider.accessToken(), "/workspaces/" + workspaceId + "/tasks").toBodilessEntity()
        );

        // 2. Assign evaluator -> can read workspace overview, CANNOT create/modify team tasks
        authedClient(owner.accessToken()).post()
            .uri("/challenges/" + challengeId + "/evaluators")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("identifier", evaluator.email(), "workspaceId", workspaceId))
            .retrieve()
            .toBodilessEntity();

        ResponseEntity<Map<String, Object>> evalWsRes = get(evaluator.accessToken(), "/workspaces/" + workspaceId).toEntity(MAP_TYPE);
        assertEquals(200, evalWsRes.getStatusCode().value());
        Map<String, Object> maskedTeam = requireMap((Map<String, Object>) requireBody(evalWsRes).get("team"));
        assertEquals("Blind Evaluation Team", maskedTeam.get("name"));
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            authedClient(evaluator.accessToken()).post()
                .uri("/workspaces/" + workspaceId + "/tasks")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("title", "Evaluator should not mutate tasks", "priority", "LOW"))
                .retrieve()
                .toBodilessEntity()
        );

        // 3. File signature validation + authorized upload/download
        byte[] validPdf = "%PDF-1.4\n%SYNERGIA test attachment\n%%EOF".getBytes(StandardCharsets.UTF_8);
        MultiValueMap<String, Object> validForm = new LinkedMultiValueMap<>();
        HttpHeaders partHeaders = new HttpHeaders();
        partHeaders.setContentType(MediaType.APPLICATION_PDF);
        validForm.add("file", new HttpEntity<>(new ByteArrayResource(validPdf) {
            @Override
            public String getFilename() { return "report.pdf"; }
        }, partHeaders));

        Map<String, Object> uploaded = requireMap(authedClient(builder.accessToken()).post()
            .uri("/workspaces/" + workspaceId + "/attachments")
            .contentType(MediaType.MULTIPART_FORM_DATA)
            .body(validForm)
            .retrieve()
            .body(MAP_TYPE));
        UUID attId = UUID.fromString((String) uploaded.get("id"));

        // Spoofed PNG bytes claiming PDF MIME must be rejected (400 Bad Request)
        byte[] fakeExecutable = "MZ\u0090\u0000FAKE_EXE".getBytes(StandardCharsets.ISO_8859_1);
        MultiValueMap<String, Object> badForm = new LinkedMultiValueMap<>();
        badForm.add("file", new HttpEntity<>(new ByteArrayResource(fakeExecutable) {
            @Override
            public String getFilename() { return "bad.pdf"; }
        }, partHeaders));
        assertThrows(HttpClientErrorException.BadRequest.class, () ->
            authedClient(builder.accessToken()).post()
                .uri("/workspaces/" + workspaceId + "/attachments")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(badForm)
                .retrieve()
                .toBodilessEntity()
        );

        Map<String, Object> downloadAccess = requireMap(
            get(builder.accessToken(), "/attachments/" + attId + "/download-access").body(MAP_TYPE)
        );
        assertEquals("STREAM", downloadAccess.get("mode"));
        assertEquals("report.pdf", downloadAccess.get("filename"));

        // Outsider cannot download workspace attachment or resolve its download link
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            get(outsider.accessToken(), "/attachments/" + attId + "/download").toBodilessEntity()
        );
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            get(outsider.accessToken(), "/attachments/" + attId + "/download-access").toBodilessEntity()
        );

        // 4. Versioned Submission v1 -> Revision Request -> Submission v2 -> Evaluation -> Finalization -> Public Solution
        Map<String, Object> subV1 = requireMap(authedClient(builder.accessToken()).post()
            .uri("/workspaces/" + workspaceId + "/submissions")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of(
                "title", "Initial Build v1",
                "summary", "First deliverable draft with attached report.",
                "extensionRequested", false,
                "items", List.of(Map.of("itemType", "DOCUMENT", "title", "Spec PDF", "attachmentId", attId))
            ))
            .retrieve()
            .body(MAP_TYPE));
        assertEquals(1, ((Number) subV1.get("versionNumber")).intValue());

        authedClient(owner.accessToken()).post()
            .uri("/submissions/" + subV1.get("id") + "/request-revision")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("reason", "Please attach integration benchmark numbers."))
            .retrieve()
            .toBodilessEntity();

        Map<String, Object> subV2 = requireMap(authedClient(builder.accessToken()).post()
            .uri("/workspaces/" + workspaceId + "/submissions")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of(
                "title", "Revised Build v2",
                "summary", "Added automated latency benchmark suite and test results.",
                "demoUrl", "https://example.org/demo-v2",
                "extensionRequested", false,
                "items", List.of(Map.of("itemType", "PROTOTYPE", "title", "Live Demo", "externalUrl", "https://example.org/demo-v2"))
            ))
            .retrieve()
            .body(MAP_TYPE));
        assertEquals(2, ((Number) subV2.get("versionNumber")).intValue());

        // Team member CANNOT evaluate their own team's submission (403 Forbidden)
        List<Map<String, Object>> scoreInputs = criteria.stream()
            .map(c -> Map.<String, Object>of("criterionId", c.get("id"), "score", 9, "comment", "Strong execution."))
            .toList();
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            authedClient(builder.accessToken()).post()
                .uri("/submissions/" + subV2.get("id") + "/evaluate")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                    "scores", scoreInputs,
                    "feedback", "Team member self-evaluation attempt should be rejected.",
                    "recommendation", "ACCEPT",
                    "releaseFeedbackToTeam", true
                ))
                .retrieve()
                .toBodilessEntity()
        );

        // Evaluate v2 as assigned evaluator
        Map<String, Object> eval = requireMap(authedClient(evaluator.accessToken()).post()
            .uri("/submissions/" + subV2.get("id") + "/evaluate")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of(
                "scores", scoreInputs,
                "feedback", "Passes all security and benchmark verification requirements cleanly.",
                "recommendation", "ACCEPT",
                "releaseFeedbackToTeam", true
            ))
            .retrieve()
            .body(MAP_TYPE));
        assertEquals(0, new BigDecimal("90.00").compareTo(new BigDecimal(eval.get("weightedScore").toString())));

        // Blind evaluation withholds feedback from team until finalization
        List<Map<String, Object>> preFinalizeSubs = authedClient(builder.accessToken()).get()
            .uri("/workspaces/" + workspaceId + "/submissions")
            .retrieve()
            .body(new ParameterizedTypeReference<>() {});
        assertNotNull(preFinalizeSubs);
        Map<String, Object> preTeamV2 = preFinalizeSubs.stream()
            .filter(s -> Integer.valueOf(2).equals(((Number) s.get("versionNumber")).intValue()))
            .findFirst().orElseThrow();
        assertEquals(0, ((List<?>) preTeamV2.get("evaluations")).size());

        // Finalize v2 & graduate to Public Solution
        authedClient(owner.accessToken()).post()
            .uri("/submissions/" + subV2.get("id") + "/finalize")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("outcome", "ACCEPTED", "decisionNote", "Approved for Impact Registry.", "releaseAllFeedback", true))
            .retrieve()
            .toBodilessEntity();

        // After finalization releases feedback, blind evaluation still masks evaluator identity from team members
        List<Map<String, Object>> postFinalizeSubs = authedClient(builder.accessToken()).get()
            .uri("/workspaces/" + workspaceId + "/submissions")
            .retrieve()
            .body(new ParameterizedTypeReference<>() {});
        assertNotNull(postFinalizeSubs);
        Map<String, Object> postTeamV2 = postFinalizeSubs.stream()
            .filter(s -> Integer.valueOf(2).equals(((Number) s.get("versionNumber")).intValue()))
            .findFirst().orElseThrow();
        List<Map<String, Object>> teamEvals = (List<Map<String, Object>>) postTeamV2.get("evaluations");
        assertEquals(1, teamEvals.size());
        assertEquals("Blind Evaluator #1", teamEvals.get(0).get("evaluatorDisplayName"));
        assertNull(teamEvals.get(0).get("evaluatorId"));

        Map<String, Object> solution = requireMap(authedClient(builder.accessToken()).post()
            .uri("/workspaces/" + workspaceId + "/complete-solution")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of(
                "title", "Offline Queue Engine Solution",
                "outcomeSummary", "Delivered deterministic sync engine cutting check-in sync errors to zero.",
                "validationNotes", "Verified under simulated blackout replay suite.",
                "demoUrl", "https://example.org/demo-v2",
                "visibility", "PUBLIC",
                "impactMetrics", List.of(Map.of(
                    "metricName", "Sync Error Rate",
                    "metricValue", "0",
                    "unit", "percent",
                    "baselineValue", "14 percent",
                    "measurementMethod", "Automated replay of 500 concurrent records"
                ))
            ))
            .retrieve()
            .body(MAP_TYPE));
        assertNotNull(solution.get("id"));
        List<Map<String, Object>> metrics = (List<Map<String, Object>>) solution.get("impactMetrics");

        Map<String, Object> confirmed = requireMap(authedClient(owner.accessToken()).post()
            .uri("/solutions/" + solution.get("id") + "/confirm")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("verificationStatus", "PUBLISHER_CONFIRMED", "confirmedMetricIds", List.of(metrics.get(0).get("id"))))
            .retrieve()
            .body(MAP_TYPE));
        assertEquals("PUBLISHER_CONFIRMED", confirmed.get("verificationStatus"));
        assertEquals(Boolean.FALSE, confirmed.get("showcase"));

        // 5. Public solutions search & verificationStatus filter + challenges sort=popular
        Map<String, Object> filteredSolutions = requireMap(get("/solutions?q=Offline&verificationStatus=PUBLISHER_CONFIRMED")
            .body(MAP_TYPE));
        List<Map<String, Object>> matchingSolutions = (List<Map<String, Object>>) filteredSolutions.get("content");
        assertTrue(matchingSolutions.stream().anyMatch(s -> "Offline Queue Engine Solution".equals(s.get("title"))));

        Map<String, Object> nonMatchingStatus = requireMap(get("/solutions?verificationStatus=PLATFORM_VERIFIED")
            .body(MAP_TYPE));
        List<Map<String, Object>> platformOnly = (List<Map<String, Object>>) nonMatchingStatus.get("content");
        assertTrue(platformOnly.stream().noneMatch(s -> "Offline Queue Engine Solution".equals(s.get("title"))));

        assertEquals(200, get("/challenges?status=PUBLISHED&sort=popular").toBodilessEntity().getStatusCode().value());

        // 6. Contribution dispute BOLA protection
        UUID contributionId = jdbcTemplate.queryForObject(
            "SELECT id FROM contribution_records WHERE workspace_id = ? LIMIT 1",
            UUID.class,
            workspaceId
        );
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            authedClient(outsider.accessToken()).post()
                .uri("/contributions/" + contributionId + "/dispute")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("reason", "Unauthorized outsider dispute attempt."))
                .retrieve()
                .toBodilessEntity()
        );
        Map<String, Object> disputed = requireMap(authedClient(builder.accessToken()).post()
            .uri("/contributions/" + contributionId + "/dispute")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("reason", "Clarifying commit scope before verification."))
            .retrieve()
            .body(MAP_TYPE));
        assertEquals("DISPUTED", disputed.get("verificationStatus"));

        // 7. Team single-membership invariant enforced on joinByInviteCode
        Map<String, Object> secondTeam = requireMap(authedClient(owner.accessToken()).post()
            .uri("/teams")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("challengeId", challengeId, "name", "Second Squad " + slug))
            .retrieve()
            .body(MAP_TYPE));
        String secondInviteCode = (String) secondTeam.get("inviteCode");
        assertThrows(HttpClientErrorException.Conflict.class, () ->
            authedClient(builder.accessToken()).post()
                .uri("/teams/join-by-code?code=" + secondInviteCode)
                .retrieve()
                .toBodilessEntity()
        );
    }
}
