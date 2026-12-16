package com.synergia.platform.common.security;

import com.synergia.platform.common.config.AppProperties;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import tools.jackson.databind.ObjectMapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.DelegatingPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final AppProperties properties;
    private final JwtService jwtService;
    private final UserAuthStateService userAuthStateService;
    private final ObjectMapper objectMapper;

    public SecurityConfig(
        AppProperties properties,
        JwtService jwtService,
        UserAuthStateService userAuthStateService,
        ObjectMapper objectMapper
    ) {
        this.properties = properties;
        this.jwtService = jwtService;
        this.userAuthStateService = userAuthStateService;
        this.objectMapper = objectMapper;
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        String idForEncode = "argon2";
        Map<String, PasswordEncoder> encoders = Map.of(
            "argon2", Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8(),
            "bcrypt", new BCryptPasswordEncoder(12)
        );
        return new DelegatingPasswordEncoder(idForEncode, encoders);
    }

    @Bean
    JwtDecoder jwtDecoder() {
        return jwtService.decoder();
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(Customizer.withDefaults())
            .csrf(csrf -> csrf.disable())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .headers(headers -> headers
                .frameOptions(frame -> frame.deny())
                .referrerPolicy(ref -> ref.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                .contentSecurityPolicy(csp -> csp.policyDirectives(
                    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
                ))
            )
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint((req, res, _) ->
                    writeProblem(res, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Authentication is required.", req.getRequestURI()))
                .accessDeniedHandler((req, res, _) ->
                    writeProblem(res, HttpStatus.FORBIDDEN, "FORBIDDEN", "You do not have permission to perform this action.", req.getRequestURI()))
            )
            .authorizeHttpRequests(auth -> auth
                // Health & OpenAPI
                .requestMatchers("/actuator/health/**", "/actuator/info").permitAll()
                .requestMatchers("/v3/api-docs/**", "/swagger-ui.html", "/swagger-ui/**").permitAll()
                // WebSocket & SSE ticket-authenticated endpoints (validated inside controller / STOMP interceptor)
                .requestMatchers("/ws/**", "/api/v1/notifications/stream").permitAll()
                // Public Auth endpoints
                .requestMatchers(HttpMethod.POST,
                    "/api/v1/auth/register",
                    "/api/v1/auth/login",
                    "/api/v1/auth/refresh",
                    "/api/v1/auth/logout",
                    "/api/v1/auth/recover",
                    "/api/v1/auth/verify-email"
                ).permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/system/capabilities", "/api/v1/system/demo-accounts").permitAll()
                // Explicit protected sub-paths BEFORE public single-segment GET wildcards
                .requestMatchers("/api/v1/users/me", "/api/v1/users/me/**").authenticated()
                .requestMatchers("/api/v1/challenges/*/applications/**").authenticated()
                .requestMatchers("/api/v1/challenges/*/teams/**").authenticated()
                .requestMatchers("/api/v1/organizations/*/members/**").authenticated()
                .requestMatchers("/api/v1/organizations/*/invitations/**").authenticated()
                .requestMatchers("/api/v1/organizations/*/dashboard/**").authenticated()
                // Public discovery GET endpoints
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/challenges",
                    "/api/v1/challenges/*",
                    "/api/v1/challenges/by-slug/*",
                    "/api/v1/solutions",
                    "/api/v1/solutions/*",
                    "/api/v1/solutions/by-slug/*",
                    "/api/v1/organizations/*",
                    "/api/v1/organizations/*/challenges",
                    "/api/v1/users/*",
                    "/api/v1/users/*/contributions",
                    "/api/v1/taxonomy/**"
                ).permitAll()
                // Moderation / Admin endpoints
                .requestMatchers("/api/v1/admin/**").hasAnyRole("MODERATOR", "PLATFORM_ADMIN")
                // Deny everything else by default
                .anyRequest().authenticated()
            )
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt
                    .decoder(jwtDecoder())
                    .jwtAuthenticationConverter(jwtAuthenticationConverter())
                )
            );

        return http.build();
    }

    @Bean
    Converter<Jwt, AbstractAuthenticationToken> jwtAuthenticationConverter() {
        return jwt -> {
            UUID userId = UUID.fromString(jwt.getSubject());
            UserAuthStateService.UserAuthState state = userAuthStateService.findCurrentState(userId)
                .orElseThrow(() -> new InvalidBearerTokenException("Account is no longer available."));
            if (!state.isActive()) {
                throw new InvalidBearerTokenException("Account is not active.");
            }
            Long claimVersion = extractTokenVersion(jwt);
            if (!userAuthStateService.isTokenVersionValid(userId, claimVersion)) {
                throw new InvalidBearerTokenException("Session has been revoked. Please sign in again.");
            }
            String effectiveRole = state.platformRole();
            SynergiaUserPrincipal principal = new SynergiaUserPrincipal(userId, state.email(), effectiveRole);
            Collection<GrantedAuthority> authorities = new ArrayList<>();
            authorities.add(new SimpleGrantedAuthority("ROLE_" + effectiveRole));
            return new UsernamePasswordAuthenticationToken(principal, jwt, authorities);
        };
    }

    private Long extractTokenVersion(Jwt jwt) {
        Object raw = jwt.getClaim("tv");
        if (raw instanceof Number n) {
            return n.longValue();
        }
        return 0L;
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        List<String> rawOrigins = (properties.cors() != null && properties.cors().allowedOrigins() != null)
            ? properties.cors().allowedOrigins()
            : List.of("http://localhost:5173");
        List<String> origins = rawOrigins.stream().map(s -> s.trim()).filter(s -> !s.isBlank()).toList();
        config.setAllowedOriginPatterns(origins.isEmpty() ? List.of("http://localhost:5173") : origins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Trace-Id", "Idempotency-Key"));
        config.setExposedHeaders(List.of("X-Trace-Id", "Content-Disposition"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }

    private void writeProblem(
        HttpServletResponse response,
        HttpStatus status,
        String code,
        String detail,
        String instance
    ) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("type", "https://synergia.platform/errors/" + code.toLowerCase(Locale.ROOT).replace('_', '-'));
        body.put("title", status.getReasonPhrase());
        body.put("status", status.value());
        body.put("detail", detail != null ? detail : "");
        body.put("instance", instance != null ? instance : "");
        body.put("code", code);
        objectMapper.writeValue(response.getWriter(), body);
    }
}
