package com.synergia.platform.common.security;

import jakarta.servlet.http.HttpServletRequest;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Resolves the real client IP address safely behind reverse proxies (e.g. Vercel -> Render).
 *
 * <p>When {@code synergia.proxy.trusted-hops} is 0 (default for direct/dev/test), forwarded
 * headers are completely ignored to prevent X-Forwarded-For spoofing. When {@code trustedHops > 0},
 * the client IP is selected right-to-left from {@code X-Forwarded-For} so attacker-prepended
 * leftmost entries cannot bypass IP-based rate limits.
 */
@Component
public class ClientIpResolver {

    private static final Pattern VALID_IP_PATTERN = Pattern.compile("^[0-9a-fA-F:.]{2,45}$");

    private final int trustedHops;

    public ClientIpResolver(@Value("${synergia.proxy.trusted-hops:0}") int trustedHops) {
        this.trustedHops = Math.max(trustedHops, 0);
    }

    public String resolve(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }
        if (trustedHops > 0) {
            String forwarded = request.getHeader("X-Forwarded-For");
            String fromHeader = extractFromForwardedFor(forwarded, trustedHops);
            if (fromHeader != null) {
                return fromHeader;
            }
        }
        String remoteAddr = normalizeIp(request.getRemoteAddr());
        return remoteAddr != null ? remoteAddr : "unknown";
    }

    static String extractFromForwardedFor(String headerValue, int trustedHops) {
        if (headerValue == null || headerValue.isBlank() || trustedHops <= 0) {
            return null;
        }
        String[] parts = headerValue.split(",");
        List<String> validHops = new ArrayList<>(parts.length);
        for (String part : parts) {
            String normalized = normalizeIp(part);
            if (normalized != null) {
                validHops.add(normalized);
            }
        }
        if (validHops.isEmpty()) {
            return null;
        }
        int targetIndex = Math.max(0, validHops.size() - trustedHops);
        return validHops.get(targetIndex);
    }

    private static String normalizeIp(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        // Strip bracketed IPv6 with optional port, e.g. [2001:db8::1]:12345
        if (trimmed.startsWith("[")) {
            int closing = trimmed.indexOf(']');
            if (closing > 1) {
                trimmed = trimmed.substring(1, closing);
            }
        } else {
            // Strip IPv4:port (single colon only, so IPv6 addresses are untouched)
            int firstColon = trimmed.indexOf(':');
            if (firstColon > 0 && firstColon == trimmed.lastIndexOf(':')) {
                trimmed = trimmed.substring(0, firstColon);
            }
        }
        int zoneIndex = trimmed.indexOf('%');
        if (zoneIndex > 0) {
            trimmed = trimmed.substring(0, zoneIndex);
        }
        return VALID_IP_PATTERN.matcher(trimmed).matches() ? trimmed : null;
    }
}
