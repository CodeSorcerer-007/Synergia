package com.synergia.platform.common.security;

import com.synergia.platform.common.exception.UnauthorizedException;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

public record SynergiaUserPrincipal(
    UUID userId,
    String email,
    String platformRole
) {
    public Collection<? extends GrantedAuthority> authorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + platformRole));
    }

    public static SynergiaUserPrincipal currentRequired() {
        return currentOptional().orElseThrow(() -> new UnauthorizedException("Authentication is required."));
    }

    public static java.util.Optional<SynergiaUserPrincipal> currentOptional() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return java.util.Optional.empty();
        }
        if (auth.getPrincipal() instanceof SynergiaUserPrincipal principal) {
            return java.util.Optional.of(principal);
        }
        if (auth instanceof JwtAuthenticationToken jwtAuth) {
            Jwt jwt = jwtAuth.getToken();
            UUID uid = UUID.fromString(jwt.getSubject());
            String email = jwt.getClaimAsString("email");
            String role = jwt.getClaimAsString("platformRole");
            return java.util.Optional.of(new SynergiaUserPrincipal(uid, email, role != null ? role : "USER"));
        }
        return java.util.Optional.empty();
    }

    public boolean isAdmin() {
        return "PLATFORM_ADMIN".equals(platformRole);
    }

    public boolean isModeratorOrAdmin() {
        return "MODERATOR".equals(platformRole) || "PLATFORM_ADMIN".equals(platformRole);
    }
}
