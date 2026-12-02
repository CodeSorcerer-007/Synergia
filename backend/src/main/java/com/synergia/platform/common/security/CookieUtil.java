package com.synergia.platform.common.security;

import com.synergia.platform.common.config.AppProperties;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

@Component
public class CookieUtil {

    public static final String REFRESH_COOKIE_NAME = "synergia_refresh";
    private final AppProperties properties;

    public CookieUtil(AppProperties properties) {
        this.properties = properties;
    }

    public ResponseCookie buildRefreshCookie(String rawToken, long maxAgeSeconds) {
        boolean secure = properties.cookie() != null && properties.cookie().secure();
        String sameSite = properties.cookie() != null && properties.cookie().sameSite() != null
            ? properties.cookie().sameSite()
            : "Lax";
        return ResponseCookie.from(REFRESH_COOKIE_NAME, rawToken)
            .httpOnly(true)
            .secure(secure)
            .sameSite(sameSite)
            .path("/api/v1/auth")
            .maxAge(Duration.ofSeconds(maxAgeSeconds))
            .build();
    }

    public ResponseCookie clearRefreshCookie() {
        return buildRefreshCookie("", 0);
    }

    public String extractRefreshToken(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (REFRESH_COOKIE_NAME.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                return cookie.getValue();
            }
        }
        return null;
    }
}
