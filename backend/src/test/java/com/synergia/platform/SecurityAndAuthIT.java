package com.synergia.platform;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.HttpClientErrorException;

class SecurityAndAuthIT extends AbstractIntegrationTest {

    @Test
    void privateEndpointsRequireAuthentication() {
        assertThrows(HttpClientErrorException.Unauthorized.class, () ->
            get("/users/me").toBodilessEntity()
        );
        assertThrows(HttpClientErrorException.Unauthorized.class, () ->
            get("/users/me/dashboard").toBodilessEntity()
        );
    }

    @Test
    void registrationGeneratesRecoveryCodesAndRefreshRotationDetectsReuse() {
        RegisteredActor actor = registerUser("Auth Tester", "auth-rot");
        assertNotNull(actor.accessToken());
        assertEquals(8, actor.recoveryCodes().size());
        assertTrue(actor.refreshCookieHeader().contains("synergia_refresh="));

        // 1. Cross-origin refresh with disallowed Origin header is rejected (403 Forbidden)
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            client().post()
                .uri("/auth/refresh")
                .header(HttpHeaders.ORIGIN, "https://evil.example.com")
                .header(HttpHeaders.COOKIE, actor.refreshCookieHeader())
                .retrieve()
                .toBodilessEntity()
        );

        // 2. Rotate refresh token once with allowed Origin -> succeeds and issues new cookie
        ResponseEntity<Map<String, Object>> refreshed = client().post()
            .uri("/auth/refresh")
            .header(HttpHeaders.ORIGIN, "http://localhost:5173")
            .header(HttpHeaders.COOKIE, actor.refreshCookieHeader())
            .retrieve()
            .toEntity(MAP_TYPE);
        assertEquals(200, refreshed.getStatusCode().value());
        String newAccessToken = (String) requireBody(refreshed).get("accessToken");
        assertNotNull(newAccessToken);
        List<String> newCookies = refreshed.getHeaders().get(HttpHeaders.SET_COOKIE);
        if (newCookies == null || newCookies.isEmpty()) {
            throw new AssertionError("Expected Set-Cookie header on refresh.");
        }
        String newCookiePair = newCookies.get(0).split(";")[0];
        assertNotEquals(actor.refreshCookieHeader(), newCookiePair);

        // 2. Replay the OLD refresh token -> must fail 401 AND revoke family!
        assertThrows(HttpClientErrorException.Unauthorized.class, () ->
            client().post()
                .uri("/auth/refresh")
                .header(HttpHeaders.COOKIE, actor.refreshCookieHeader())
                .retrieve()
                .toBodilessEntity()
        );

        // 3. Using the newer cookie after reuse detection -> ALSO rejected 401!
        assertThrows(HttpClientErrorException.Unauthorized.class, () ->
            client().post()
                .uri("/auth/refresh")
                .header(HttpHeaders.COOKIE, newCookiePair)
                .retrieve()
                .toBodilessEntity()
        );
    }

    @Test
    void recoveryCodeWorksOnceAndDeactivatedUsersAreBlocked() {
        RegisteredActor actor = registerUser("Recover User", "recover");
        String singleUseCode = actor.recoveryCodes().get(0);

        // Reset password via recovery code
        ResponseEntity<Map<String, Object>> recovered = client().post()
            .uri("/auth/recover")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of(
                "email", actor.email(),
                "recoveryCode", singleUseCode,
                "newPassword", "RecoveredPass999!"
            ))
            .retrieve()
            .toEntity(MAP_TYPE);
        assertEquals(200, recovered.getStatusCode().value());
        String freshToken = (String) requireBody(recovered).get("accessToken");

        // Reusing same code must fail
        assertThrows(HttpClientErrorException.Unauthorized.class, () ->
            client().post()
                .uri("/auth/recover")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                    "email", actor.email(),
                    "recoveryCode", singleUseCode,
                    "newPassword", "RecoveredPass888!"
                ))
                .retrieve()
                .toBodilessEntity()
        );

        // Deactivate account -> existing access token rejected IMMEDIATELY (401) AND subsequent login blocked
        authedClient(freshToken).post().uri("/users/me/deactivate").retrieve().toBodilessEntity();
        assertThrows(HttpClientErrorException.Unauthorized.class, () ->
            get(freshToken, "/users/me").toBodilessEntity()
        );
        assertThrows(HttpClientErrorException.Unauthorized.class, () ->
            client().post()
                .uri("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("email", actor.email(), "password", "RecoveredPass999!"))
                .retrieve()
                .toBodilessEntity()
        );
    }

    @Test
    void passwordChangeAndAdminRoleDemotionTakeEffectImmediatelyOnExistingJwt() {
        RegisteredActor user = registerUser("Live Revoke User", "live-rev");
        assertEquals(200, get(user.accessToken(), "/users/me").toBodilessEntity().getStatusCode().value());

        // Changing password immediately invalidates the previously issued access token
        authedClient(user.accessToken()).post()
            .uri("/auth/change-password")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("currentPassword", "TestPassword123!", "newPassword", "NewStrongPass456!"))
            .retrieve()
            .toBodilessEntity();
        assertThrows(HttpClientErrorException.Unauthorized.class, () ->
            get(user.accessToken(), "/users/me").toBodilessEntity()
        );

        // Fresh login after password change works; promoting to PLATFORM_ADMIN grants /admin/overview immediately
        ResponseEntity<Map<String, Object>> reLogged = client().post()
            .uri("/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("email", user.email(), "password", "NewStrongPass456!"))
            .retrieve()
            .toEntity(MAP_TYPE);
        String freshJwt = (String) requireBody(reLogged).get("accessToken");
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            get(freshJwt, "/admin/overview").toBodilessEntity()
        );

        // Promote to PLATFORM_ADMIN via another admin account -> SAME JWT immediately gains admin access
        RegisteredActor bootstrapAdmin = registerUser("Bootstrap Admin", "boot-adm");
        promoteToRole(bootstrapAdmin.userId(), "PLATFORM_ADMIN");
        authedClient(bootstrapAdmin.accessToken()).patch()
            .uri("/admin/users/" + user.userId())
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("platformRole", "PLATFORM_ADMIN"))
            .retrieve()
            .toBodilessEntity();
        assertEquals(200, get(freshJwt, "/admin/overview").toBodilessEntity().getStatusCode().value());

        // Demote back to USER -> SAME JWT is IMMEDIATELY forbidden (403), no 15-minute delay!
        authedClient(bootstrapAdmin.accessToken()).patch()
            .uri("/admin/users/" + user.userId())
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("platformRole", "USER"))
            .retrieve()
            .toBodilessEntity();
        assertThrows(HttpClientErrorException.Forbidden.class, () ->
            get(freshJwt, "/admin/overview").toBodilessEntity()
        );
    }

    @Test
    void xForwardedForHeaderSpoofingCannotBypassIpRateLimit() {
        String targetEmail = "xff-spoof-" + UUID.randomUUID().toString().substring(0, 8) + "@synergia.test";
        for (int i = 1; i <= 8; i++) {
            final int attempt = i;
            assertThrows(HttpClientErrorException.Unauthorized.class, () ->
                client().post()
                    .uri("/auth/recover")
                    .header("X-Forwarded-For", "198.51.100." + attempt)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                        "email", targetEmail,
                        "recoveryCode", "ABCDE-FGHJK",
                        "newPassword", "RecoveredPass777!"
                    ))
                    .retrieve()
                    .toBodilessEntity()
            );
        }
        assertThrows(HttpClientErrorException.TooManyRequests.class, () ->
            client().post()
                .uri("/auth/recover")
                .header("X-Forwarded-For", "198.51.100.99")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                    "email", targetEmail,
                    "recoveryCode", "ABCDE-FGHJK",
                    "newPassword", "RecoveredPass777!"
                ))
                .retrieve()
                .toBodilessEntity()
        );
    }
}
