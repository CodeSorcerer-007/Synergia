package com.synergia.platform;

import com.synergia.platform.common.security.UserAuthStateService;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.BeforeAll;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.web.client.RestClient;
import org.testcontainers.DockerClientFactory;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
public abstract class AbstractIntegrationTest {

    private static PostgreSQLContainer postgresContainer;

    @LocalServerPort
    protected int port;

    @Autowired
    protected JdbcTemplate jdbcTemplate;

    @Autowired
    protected UserAuthStateService userAuthStateService;

    public record RegisteredActor(UUID userId, String email, String username, String accessToken, List<String> recoveryCodes, String refreshCookieHeader) {}

    @DynamicPropertySource
    static void registerDatasource(DynamicPropertyRegistry registry) {
        if (isDockerAvailable()) {
            if (postgresContainer == null) {
                postgresContainer = new PostgreSQLContainer(DockerImageName.parse("postgres:18-alpine"));
                postgresContainer.start();
            }
            registry.add("spring.datasource.url", postgresContainer::getJdbcUrl);
            registry.add("spring.datasource.username", postgresContainer::getUsername);
            registry.add("spring.datasource.password", postgresContainer::getPassword);
        }
    }

    private static boolean isDockerAvailable() {
        try {
            return DockerClientFactory.instance().isDockerAvailable();
        } catch (Throwable ignored) {
            return false;
        }
    }

    @BeforeAll
    static void ensureCleanLocalDatabaseIfNoDocker() {
        if (isDockerAvailable()) {
            return;
        }
        String url = System.getenv().getOrDefault("TEST_DB_URL", "jdbc:postgresql://localhost:5432/synergia_test");
        String user = System.getenv().getOrDefault("TEST_DB_USER", "synergia");
        String pass = System.getenv().getOrDefault("TEST_DB_PASSWORD", "synergia_dev_change_me");
        try (Connection c = DriverManager.getConnection(url, user, pass); Statement st = c.createStatement()) {
            st.execute("""
                DO $$
                DECLARE r RECORD;
                BEGIN
                    FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT IN ('flyway_schema_history', 'challenge_categories', 'skills'))
                    LOOP
                        EXECUTE 'TRUNCATE TABLE ' || quote_ident(r.tablename) || ' CASCADE';
                    END LOOP;
                END $$;
            """);
        } catch (Exception ignored) {
        }
    }

    protected static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE =
        new ParameterizedTypeReference<>() {};

    protected static Map<String, Object> requireMap(@Nullable Map<String, Object> body) {
        if (body == null) {
            throw new AssertionError("Expected non-null JSON map response body.");
        }
        return body;
    }

    protected static Map<String, Object> requireBody(ResponseEntity<Map<String, Object>> response) {
        return requireMap(response.getBody());
    }

    protected RestClient client() {
        return RestClient.builder()
            .baseUrl("http://localhost:" + port + "/api/v1")
            .build();
    }

    protected RestClient authedClient(String accessToken) {
        return RestClient.builder()
            .baseUrl("http://localhost:" + port + "/api/v1")
            .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
            .build();
    }

    protected RestClient.ResponseSpec get(String uri) {
        return client().method(HttpMethod.GET).uri(uri).retrieve();
    }

    protected RestClient.ResponseSpec get(String accessToken, String uri) {
        return authedClient(accessToken).method(HttpMethod.GET).uri(uri).retrieve();
    }

    protected RestClient.ResponseSpec delete(String accessToken, String uri) {
        return authedClient(accessToken).method(HttpMethod.DELETE).uri(uri).retrieve();
    }

    @SuppressWarnings("unchecked")
    protected RegisteredActor registerUser(String displayName, String emailPrefix) {
        String email = emailPrefix + "-" + UUID.randomUUID().toString().substring(0, 8) + "@synergia.test";
        ResponseEntity<Map<String, Object>> res = client().post()
            .uri("/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of(
                "displayName", displayName,
                "email", email,
                "password", "TestPassword123!",
                "termsAccepted", true
            ))
            .retrieve()
            .toEntity(MAP_TYPE);

        Map<String, Object> body = requireBody(res);
        Map<String, Object> userMap = requireMap((Map<String, Object>) body.get("user"));
        List<String> cookies = res.getHeaders().get(HttpHeaders.SET_COOKIE);
        String cookiePair = cookies != null && !cookies.isEmpty() ? cookies.get(0).split(";")[0] : "";
        return new RegisteredActor(
            UUID.fromString((String) userMap.get("userId")),
            (String) userMap.get("email"),
            (String) userMap.get("username"),
            (String) body.get("accessToken"),
            (List<String>) body.get("recoveryCodes"),
            cookiePair
        );
    }

    protected String loginUser(String email, String password) {
        ResponseEntity<Map<String, Object>> res = client().post()
            .uri("/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("email", email, "password", password))
            .retrieve()
            .toEntity(MAP_TYPE);
        return (String) requireBody(res).get("accessToken");
    }

    protected void promoteToRole(UUID userId, String role) {
        jdbcTemplate.update("UPDATE users SET platform_role = ? WHERE id = ?", role, userId);
        userAuthStateService.evictUserState(userId);
    }
}
