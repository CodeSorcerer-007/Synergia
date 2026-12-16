package com.synergia.platform.auth.api;

import com.synergia.platform.auth.api.AuthDtos.*;
import com.synergia.platform.auth.service.AuthService;
import com.synergia.platform.common.config.AppProperties;
import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.security.ClientIpResolver;
import com.synergia.platform.common.security.CookieUtil;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.security.WsTicketService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final CookieUtil cookieUtil;
    private final WsTicketService wsTicketService;
    private final AppProperties properties;
    private final ClientIpResolver clientIpResolver;

    public AuthController(
        AuthService authService,
        CookieUtil cookieUtil,
        WsTicketService wsTicketService,
        AppProperties properties,
        ClientIpResolver clientIpResolver
    ) {
        this.authService = authService;
        this.cookieUtil = cookieUtil;
        this.wsTicketService = wsTicketService;
        this.properties = properties;
        this.clientIpResolver = clientIpResolver;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
        @Valid @RequestBody RegisterRequest request,
        HttpServletRequest httpReq,
        HttpServletResponse httpRes
    ) {
        var result = authService.register(request, extractClientIp(httpReq), httpReq.getHeader("User-Agent"));
        addRefreshCookie(httpRes, result.rawRefreshToken());
        return ResponseEntity.status(HttpStatus.CREATED).body(result.response());
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
        @Valid @RequestBody LoginRequest request,
        HttpServletRequest httpReq,
        HttpServletResponse httpRes
    ) {
        var result = authService.login(request, extractClientIp(httpReq), httpReq.getHeader("User-Agent"));
        addRefreshCookie(httpRes, result.rawRefreshToken());
        return ResponseEntity.ok(result.response());
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(HttpServletRequest httpReq, HttpServletResponse httpRes) {
        verifyCookieRequestOrigin(httpReq);
        String rawRefresh = cookieUtil.extractRefreshToken(httpReq);
        var result = authService.refresh(rawRefresh, extractClientIp(httpReq), httpReq.getHeader("User-Agent"));
        addRefreshCookie(httpRes, result.rawRefreshToken());
        return ResponseEntity.ok(result.response());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest httpReq, HttpServletResponse httpRes) {
        verifyCookieRequestOrigin(httpReq);
        String rawRefresh = cookieUtil.extractRefreshToken(httpReq);
        authService.logout(rawRefresh);
        httpRes.addHeader(HttpHeaders.SET_COOKIE, cookieUtil.clearRefreshCookie().toString());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/recover")
    public ResponseEntity<AuthResponse> recover(
        @Valid @RequestBody RecoverAccountRequest request,
        HttpServletRequest httpReq,
        HttpServletResponse httpRes
    ) {
        var result = authService.recoverAccount(request, extractClientIp(httpReq), httpReq.getHeader("User-Agent"));
        addRefreshCookie(httpRes, result.rawRefreshToken());
        return ResponseEntity.ok(result.response());
    }

    @PostMapping("/recovery-codes/rotate")
    public ResponseEntity<RecoveryCodesResponse> rotateRecoveryCodes(
        @Valid @RequestBody RotateRecoveryCodesRequest request
    ) {
        var principal = SynergiaUserPrincipal.currentRequired();
        var codes = authService.rotateRecoveryCodes(principal.userId(), request);
        return ResponseEntity.ok(new RecoveryCodesResponse(codes));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Void> changePassword(
        @Valid @RequestBody ChangePasswordRequest request,
        HttpServletResponse httpRes
    ) {
        var principal = SynergiaUserPrincipal.currentRequired();
        authService.changePassword(principal.userId(), request);
        httpRes.addHeader(HttpHeaders.SET_COOKIE, cookieUtil.clearRefreshCookie().toString());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/verify-email")
    public ResponseEntity<Map<String, Object>> verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
        authService.verifyEmail(request.token());
        return ResponseEntity.ok(Map.of("verified", true));
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<Map<String, Object>> resendVerification(HttpServletRequest httpReq) {
        var principal = SynergiaUserPrincipal.currentRequired();
        boolean sent = authService.resendVerification(principal, extractClientIp(httpReq));
        return ResponseEntity.ok(Map.of("emailSent", sent));
    }

    @PostMapping("/ws-ticket")
    public ResponseEntity<WsTicketResponse> issueWsTicket() {
        var principal = SynergiaUserPrincipal.currentRequired();
        String ticket = wsTicketService.issueTicket(principal);
        return ResponseEntity.ok(new WsTicketResponse(ticket, 60));
    }

    private void addRefreshCookie(HttpServletResponse httpRes, String rawRefreshToken) {
        long maxAge = properties.jwt().refreshExpirationSeconds();
        httpRes.addHeader(HttpHeaders.SET_COOKIE, cookieUtil.buildRefreshCookie(rawRefreshToken, maxAge).toString());
    }

    private String extractClientIp(HttpServletRequest req) {
        return clientIpResolver.resolve(req);
    }

    private void verifyCookieRequestOrigin(HttpServletRequest req) {
        String origin = req.getHeader("Origin");
        if (origin == null || origin.isBlank()) {
            return;
        }
        String normalizedOrigin = origin.trim().replaceAll("/+$", "");
        java.util.List<String> allowed = (properties.cors() != null && properties.cors().allowedOrigins() != null)
            ? properties.cors().allowedOrigins()
            : java.util.List.of("http://localhost:5173");
        boolean matched = allowed.stream()
            .filter(a -> a != null && !a.isBlank())
            .map(a -> a.trim().replaceAll("/+$", ""))
            .anyMatch(pattern -> pattern.equalsIgnoreCase(normalizedOrigin)
                || (pattern.contains("*") && normalizedOrigin.matches(
                    pattern.replace(".", "\\.").replace("*", ".*")
                )));
        if (!matched) {
            throw new ForbiddenActionException("Cross-origin cookie request is not permitted.");
        }
    }
}
