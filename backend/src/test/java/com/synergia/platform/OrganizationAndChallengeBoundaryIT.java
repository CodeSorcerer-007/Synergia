package com.synergia.platform;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.web.client.HttpClientErrorException;

class OrganizationAndChallengeBoundaryIT extends AbstractIntegrationTest {

    @Test
    void orgRolesChallengeCreationDuplicateApplicationAndAcceptanceTransactionWork() {
        RegisteredActor owner = registerUser("Org Owner", "org-own");
        RegisteredActor member = registerUser("Org Member", "org-mem");
        RegisteredActor builder = registerUser("Builder Applicant", "org-bld");

        // 1. Create Organization
        String orgSlug = "org-" + UUID.randomUUID().toString().substring(0, 8);
        Map<String, Object> org = requireMap(authedClient(owner.accessToken()).post()
            .uri("/organizations")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of(
                "name", "Boundary Lab " + orgSlug,
                "slug", orgSlug,
                "description", "Testing RBAC and challenge lifecycle boundaries end to end.",
                "orgType", "CIVIC",
                "visibility", "PUBLIC"
            ))
            .retrieve()
            .body(MAP_TYPE));
        UUID orgId = UUID.fromString((String) org.get("id"));

        // 2. Invite member as MEMBER and accept
        Map<String, Object> invite = requireMap(authedClient(owner.accessToken()).post()
            .uri("/organizations/" + orgId + "/invitations")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("identifier", member.email(), "role", "MEMBER"))
            .retrieve()
            .body(MAP_TYPE));
        UUID invId = UUID.fromString((String) invite.get("invitationId"));
        authedClient(member.accessToken()).post()
            .uri("/organization-invitations/" + invId + "/accept")
            .retrieve()
            .toBodilessEntity();

        // Member cannot self-promote to OWNER or invite others
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            authedClient(member.accessToken()).patch()
                .uri("/organizations/" + orgId + "/members/" + member.userId())
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("role", "OWNER"))
                .retrieve()
                .toBodilessEntity()
        );

        // Last owner cannot remove self
        assertThrows(HttpClientErrorException.BadRequest.class, () ->
            delete(owner.accessToken(), "/organizations/" + orgId + "/members/" + owner.userId())
                .toBodilessEntity()
        );

        // 3. Create & Publish Challenge
        Map<String, Object> challenge = requireMap(authedClient(owner.accessToken()).post()
            .uri("/challenges")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.ofEntries(
                Map.entry("organizationId", orgId),
                Map.entry("categorySlug", "software-systems"),
                Map.entry("title", "Resilient Queue Benchmark " + orgSlug),
                Map.entry("summary", "Benchmark offline-first sync throughput across constrained devices."),
                Map.entry("problemStatement", "Shelter laptops disconnect frequently and require idempotent merge ordering."),
                Map.entry("desiredOutcome", "Working sync engine + latency benchmark report."),
                Map.entry("expectedDeliverables", "Open repository and deterministic test suite."),
                Map.entry("difficulty", "INTERMEDIATE"),
                Map.entry("participationMode", "TEAM"),
                Map.entry("visibility", "PUBLIC"),
                Map.entry("blindEvaluation", false),
                Map.entry("allowResubmission", true),
                Map.entry("maxTeamSize", 4),
                Map.entry("evaluationCriteria", List.of(
                    Map.of("name", "Correctness", "description", "Data consistency", "maxScore", 10, "weightPercent", 60),
                    Map.of("name", "Docs", "description", "Reproducibility", "maxScore", 10, "weightPercent", 40)
                ))
            ))
            .retrieve()
            .body(MAP_TYPE));
        UUID challengeId = UUID.fromString((String) challenge.get("id"));
        assertEquals("DRAFT", challenge.get("status"));

        authedClient(owner.accessToken()).post()
            .uri("/challenges/" + challengeId + "/publish")
            .retrieve()
            .toBodilessEntity();

        // 4. Submit Application & verify duplicate blocked (409 Conflict)
        Map<String, Object> app = requireMap(authedClient(builder.accessToken()).post()
            .uri("/challenges/" + challengeId + "/applications")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of(
                "motivation", "Built offline IndexedDB queues in Java/React for civic emergency teams.",
                "proposedContribution", "Sync endpoint + deterministic merge test suite.",
                "availabilityNote", "15 hrs/week"
            ))
            .retrieve()
            .body(MAP_TYPE));
        UUID appId = UUID.fromString((String) app.get("id"));

        assertThrows(HttpClientErrorException.Conflict.class, () ->
            authedClient(builder.accessToken()).post()
                .uri("/challenges/" + challengeId + "/applications")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                    "motivation", "Duplicate submission attempt should conflict immediately.",
                    "proposedContribution", "Duplicate test",
                    "availabilityNote", "10 hrs/week"
                ))
                .retrieve()
                .toBodilessEntity()
        );

        // 5. Shortlist -> Clarify -> Respond -> Accept atomically creates team + workspace
        authedClient(owner.accessToken()).post()
            .uri("/applications/" + appId + "/shortlist")
            .retrieve()
            .toBodilessEntity();

        Map<String, Object> clarified = requireMap(authedClient(owner.accessToken()).post()
            .uri("/applications/" + appId + "/request-clarification")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("prompt", "Can you cover offline encryption keys?"))
            .retrieve()
            .body(MAP_TYPE));
        assertEquals("SHORTLISTED", clarified.get("status"));
        assertEquals("Can you cover offline encryption keys?", clarified.get("clarificationPrompt"));

        authedClient(builder.accessToken()).post()
            .uri("/applications/" + appId + "/respond-clarification")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("response", "Yes, WebCrypto AES-GCM key rotation per operator shift."))
            .retrieve()
            .toBodilessEntity();

        Map<String, Object> accepted = requireMap(authedClient(owner.accessToken()).post()
            .uri("/applications/" + appId + "/accept")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("note", "Welcome aboard!", "createTeamName", "Sync Pioneers"))
            .retrieve()
            .body(MAP_TYPE));

        assertEquals("ACCEPTED", accepted.get("status"));
        assertNotNull(accepted.get("assignedWorkspaceId"));
    }
}
