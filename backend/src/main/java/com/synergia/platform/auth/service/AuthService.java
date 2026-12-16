package com.synergia.platform.auth.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.synergia.platform.auth.api.AuthDtos.*;
import com.synergia.platform.auth.domain.RecoveryCode;
import com.synergia.platform.auth.domain.RefreshSession;
import com.synergia.platform.auth.repository.RecoveryCodeRepository;
import com.synergia.platform.auth.repository.RefreshSessionRepository;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.config.AppProperties;
import com.synergia.platform.common.email.EmailDeliveryService;
import com.synergia.platform.common.events.OutboxEvent;
import com.synergia.platform.common.events.OutboxEventRepository;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ConflictException;
import com.synergia.platform.common.exception.UnauthorizedException;
import com.synergia.platform.common.security.JwtService;
import com.synergia.platform.common.security.RateLimiterService;
import com.synergia.platform.common.security.RealtimeSessionRegistry;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.security.TokenHashUtil;
import com.synergia.platform.common.security.UserAuthStateService;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class AuthService {

    private static final int RECOVERY_CODE_COUNT = 8;

    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final RecoveryCodeRepository recoveryCodeRepository;
    private final RefreshSessionRepository refreshSessionRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RateLimiterService rateLimiter;
    private final EmailDeliveryService emailDeliveryService;
    private final AuditService auditService;
    private final AppProperties properties;
    private final int registerRateLimit;
    private final long refreshGraceSeconds;
    private final TransactionTemplate transactionTemplate;
    private final OutboxEventRepository outboxEventRepository;
    private final UserAuthStateService userAuthStateService;
    private final RealtimeSessionRegistry realtimeSessionRegistry;
    private final String dummyPasswordHash;
    private final Cache<String, RecentRotation> recentRotations = Caffeine.newBuilder()
        .maximumSize(10_000)
        .expireAfterWrite(Duration.ofSeconds(30))
        .build();

    public AuthService(
        UserRepository userRepository,
        UserProfileRepository profileRepository,
        RecoveryCodeRepository recoveryCodeRepository,
        RefreshSessionRepository refreshSessionRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        RateLimiterService rateLimiter,
        EmailDeliveryService emailDeliveryService,
        AuditService auditService,
        AppProperties properties,
        int registerRateLimit
    ) {
        this(
            userRepository, profileRepository, recoveryCodeRepository, refreshSessionRepository,
            passwordEncoder, jwtService, rateLimiter, emailDeliveryService, auditService,
            properties, registerRateLimit, 0L, null, null, null, null
        );
    }

    @Autowired
    public AuthService(
        UserRepository userRepository,
        UserProfileRepository profileRepository,
        RecoveryCodeRepository recoveryCodeRepository,
        RefreshSessionRepository refreshSessionRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        RateLimiterService rateLimiter,
        EmailDeliveryService emailDeliveryService,
        AuditService auditService,
        AppProperties properties,
        @Value("${synergia.rate-limit.register-max:10}") int registerRateLimit,
        @Value("${synergia.jwt.refresh-grace-seconds:0}") long refreshGraceSeconds,
        TransactionTemplate transactionTemplate,
        OutboxEventRepository outboxEventRepository,
        UserAuthStateService userAuthStateService,
        RealtimeSessionRegistry realtimeSessionRegistry
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.recoveryCodeRepository = recoveryCodeRepository;
        this.refreshSessionRepository = refreshSessionRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.rateLimiter = rateLimiter;
        this.emailDeliveryService = emailDeliveryService;
        this.auditService = auditService;
        this.properties = properties;
        this.registerRateLimit = Math.max(registerRateLimit, 1);
        this.refreshGraceSeconds = Math.max(refreshGraceSeconds, 0L);
        this.transactionTemplate = transactionTemplate;
        this.outboxEventRepository = outboxEventRepository;
        this.userAuthStateService = userAuthStateService;
        this.realtimeSessionRegistry = realtimeSessionRegistry;
        this.dummyPasswordHash = initDummyPasswordHash(passwordEncoder);
    }

    public record AuthSessionResult(AuthResponse response, String rawRefreshToken) {}

    private record PendingVerificationSession(AuthSessionResult session, User user, String rawVerificationToken) {}

    private record RecentRotation(AuthSessionResult result, String ipHash, String userAgent, Instant rotatedAt) {}

    public AuthSessionResult register(RegisterRequest req, String clientIp, String userAgent) {
        int regLimit = properties.seed() != null && properties.seed().enabled()
            ? Math.max(100, registerRateLimit)
            : registerRateLimit;
        rateLimiter.checkLimit("auth-register", safeKey(clientIp), regLimit, Duration.ofMinutes(10));
        validatePasswordStrength(req.password());

        String normalizedEmail = normalizeEmail(req.email());
        // Perform CPU-heavy Argon2id password encoding outside the DB transaction so connections stay free.
        String encodedPassword = passwordEncoder.encode(req.password());
        String rawVerificationToken = TokenHashUtil.generateOpaqueToken(32);

        PendingVerificationSession pending = executeInTx(() -> {
            if (userRepository.existsByNormalizedEmail(normalizedEmail)) {
                throw new ConflictException("EMAIL_IN_USE", "An account with this email already exists.");
            }

            UUID userId = UUID.randomUUID();
            User user = new User(
                userId,
                req.email().trim(),
                normalizedEmail,
                encodedPassword,
                "USER"
            );
            user.setVerificationToken(
                TokenHashUtil.sha256Hex(rawVerificationToken),
                Instant.now().plus(Duration.ofHours(24))
            );
            user = userRepository.save(user);

            String username = generateUniqueUsername(req.displayName());
            UserProfile profile = new UserProfile(user, username, req.displayName().trim());
            profileRepository.save(profile);

            List<String> plaintextCodes = generateAndStoreRecoveryCodes(userId);
            String rawRefreshToken = createRefreshSession(userId, UUID.randomUUID(), clientIp, userAgent);

            boolean emailQueued = enqueueVerificationIfAvailable(user, rawVerificationToken);
            auditService.recordWithActor(
                userId, normalizedEmail, "USER_REGISTERED", "USER", userId,
                Map.of("username", username, "emailVerificationAvailable", emailDeliveryService.isEmailDeliveryAvailable())
            );
            AuthSessionResult baseResult = buildAuthSessionResult(
                user, profile, plaintextCodes, emailQueued, rawRefreshToken
            );
            return new PendingVerificationSession(baseResult, user, rawVerificationToken);
        });

        if (outboxEventRepository == null) {
            boolean emailSent = sendVerificationIfAvailable(pending.user(), pending.rawVerificationToken());
            if (emailSent) {
                AuthResponse base = pending.session().response();
                AuthResponse updated = new AuthResponse(
                    base.accessToken(),
                    base.expiresInSeconds(),
                    base.user(),
                    base.recoveryCodes(),
                    true
                );
                return new AuthSessionResult(updated, pending.session().rawRefreshToken());
            }
        }
        return pending.session();
    }

    @Transactional
    public AuthSessionResult login(LoginRequest req, String clientIp, String userAgent) {
        String normalizedEmail = normalizeEmail(req.email());
        String ipHash = safeKey(clientIp);
        String ipEmailKey = ipHash + ":" + normalizedEmail;
        rateLimiter.checkLimit("auth-login-ip", ipHash, 20, Duration.ofMinutes(5));
        rateLimiter.checkLimit("auth-login-ip-email", ipEmailKey, 10, Duration.ofMinutes(5));

        Optional<User> userOpt = userRepository.findByNormalizedEmail(normalizedEmail);
        String hashToVerify = userOpt.map(u -> u.getPasswordHash()).orElse(dummyPasswordHash);
        boolean passwordMatches = passwordEncoder.matches(req.password(), hashToVerify);
        if (userOpt.isEmpty() || !passwordMatches) {
            throw new UnauthorizedException("Invalid email or password.");
        }
        User user = userOpt.get();

        if (!"ACTIVE".equals(user.getStatus())) {
            throw new UnauthorizedException("Account is currently " + user.getStatus().toLowerCase(Locale.ROOT) + ".");
        }

        UserProfile profile = profileRepository.findById(user.getId())
            .orElseThrow(() -> new UnauthorizedException("Account profile unavailable."));

        rateLimiter.resetLimit("auth-login-ip-email", ipEmailKey);
        String rawRefreshToken = createRefreshSession(user.getId(), UUID.randomUUID(), clientIp, userAgent);
        auditService.recordWithActor(user.getId(), normalizedEmail, "USER_LOGIN", "USER", user.getId(), Map.of());
        return buildAuthSessionResult(user, profile, null, false, rawRefreshToken);
    }

    @Transactional(noRollbackFor = UnauthorizedException.class)
    public AuthSessionResult refresh(String rawRefreshToken, String clientIp, String userAgent) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new UnauthorizedException("Refresh session missing.");
        }
        String tokenHash = TokenHashUtil.sha256Hex(rawRefreshToken);
        String ipHash = safeKey(clientIp);
        String truncatedUa = truncate(userAgent, 255);

        RefreshSession session = refreshSessionRepository.findByTokenHashForUpdate(tokenHash)
            .orElseThrow(() -> new UnauthorizedException("Invalid refresh session."));

        if (session.isRevoked()) {
            if (refreshGraceSeconds > 0 && session.getReplacedById() != null) {
                RecentRotation recent = recentRotations.getIfPresent(tokenHash);
                if (recent != null
                    && Instant.now().isBefore(recent.rotatedAt().plusSeconds(refreshGraceSeconds))
                    && Objects.equals(recent.ipHash(), ipHash)
                    && Objects.equals(recent.userAgent(), truncatedUa)) {
                    return recent.result();
                }
            }
            // Reuse detection: revoke entire token family immediately
            recentRotations.invalidate(tokenHash);
            refreshSessionRepository.revokeFamily(session.getFamilyId());
            if (userAuthStateService != null) {
                userAuthStateService.revokeAllAccessTokens(session.getUserId());
            }
            if (realtimeSessionRegistry != null) {
                realtimeSessionRegistry.disconnectUser(session.getUserId(), "Session revoked due to refresh reuse.");
            }
            auditService.recordWithActor(
                session.getUserId(), null, "REFRESH_REUSE_DETECTED", "SESSION_FAMILY", session.getFamilyId(), Map.of()
            );
            throw new UnauthorizedException("Session was revoked for security. Please sign in again.");
        }

        if (session.isExpired()) {
            session.revoke(null);
            refreshSessionRepository.save(session);
            throw new UnauthorizedException("Session expired. Please sign in again.");
        }

        User user = userRepository.findById(session.getUserId())
            .orElseThrow(() -> new UnauthorizedException("Account no longer available."));
        if (!"ACTIVE".equals(user.getStatus())) {
            refreshSessionRepository.revokeAllActiveForUser(user.getId());
            throw new UnauthorizedException("Account is not active.");
        }

        UserProfile profile = profileRepository.findById(user.getId())
            .orElseThrow(() -> new UnauthorizedException("Account profile unavailable."));

        UUID newSessionId = UUID.randomUUID();
        String newRawRefreshToken = TokenHashUtil.generateOpaqueToken(48);
        session.revoke(newSessionId);
        refreshSessionRepository.save(session);

        RefreshSession replacement = new RefreshSession(
            newSessionId,
            user.getId(),
            session.getFamilyId(),
            TokenHashUtil.sha256Hex(newRawRefreshToken),
            Instant.now().plusSeconds(properties.jwt().refreshExpirationSeconds()),
            truncatedUa,
            ipHash
        );
        refreshSessionRepository.save(replacement);

        AuthSessionResult result = buildAuthSessionResult(user, profile, null, false, newRawRefreshToken);
        if (refreshGraceSeconds > 0) {
            recentRotations.put(tokenHash, new RecentRotation(result, ipHash, truncatedUa, Instant.now()));
        }
        return result;
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        refreshSessionRepository.findByTokenHash(TokenHashUtil.sha256Hex(rawRefreshToken))
            .ifPresent(session -> {
                if (!session.isRevoked()) {
                    session.revoke(null);
                    refreshSessionRepository.save(session);
                }
            });
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest req) {
        validatePasswordStrength(req.newPassword());
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new UnauthorizedException("User not found."));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("INVALID_CURRENT_PASSWORD", "Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
        refreshSessionRepository.revokeAllActiveForUser(userId);
        revokeActiveAccessAndStreams(userId, "Password changed.");
        auditService.recordWithActor(userId, user.getNormalizedEmail(), "PASSWORD_CHANGED", "USER", userId, Map.of());
    }

    @Transactional
    public AuthSessionResult recoverAccount(RecoverAccountRequest req, String clientIp, String userAgent) {
        String normalizedEmail = normalizeEmail(req.email());
        rateLimiter.checkLimit("auth-recover", safeKey(clientIp) + ":" + normalizedEmail, 8, Duration.ofMinutes(15));
        validatePasswordStrength(req.newPassword());

        Optional<User> userOpt = userRepository.findByNormalizedEmail(normalizedEmail);
        if (userOpt.isEmpty()) {
            // Normalize response timing for non-existent accounts
            hashRecoveryCode(UUID.randomUUID(), TokenHashUtil.normalizeRecoveryCode(req.recoveryCode()));
            throw new UnauthorizedException("Invalid email or recovery code.");
        }
        User user = userOpt.get();
        if (!"ACTIVE".equals(user.getStatus())) {
            throw new UnauthorizedException("Account cannot be recovered in its current state.");
        }

        String normalizedCode = TokenHashUtil.normalizeRecoveryCode(req.recoveryCode());
        if (normalizedCode.isEmpty()) {
            throw new UnauthorizedException("Invalid email or recovery code.");
        }
        String candidateHash = hashRecoveryCode(user.getId(), normalizedCode);
        byte[] candidateBytes = candidateHash.getBytes(StandardCharsets.UTF_8);

        List<RecoveryCode> unusedCodes = recoveryCodeRepository.findByUserIdAndUsedAtIsNull(user.getId());
        RecoveryCode matched = null;
        for (RecoveryCode rc : unusedCodes) {
            if (MessageDigest.isEqual(rc.getCodeHash().getBytes(StandardCharsets.UTF_8), candidateBytes)) {
                matched = rc;
                break;
            }
        }
        if (matched == null) {
            throw new UnauthorizedException("Invalid email or recovery code.");
        }

        matched.markUsed();
        recoveryCodeRepository.save(matched);

        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
        refreshSessionRepository.revokeAllActiveForUser(user.getId());
        revokeActiveAccessAndStreams(user.getId(), "Account recovered with new password.");

        UserProfile profile = profileRepository.findById(user.getId())
            .orElseThrow(() -> new UnauthorizedException("Account profile unavailable."));
        String rawRefreshToken = createRefreshSession(user.getId(), UUID.randomUUID(), clientIp, userAgent);

        auditService.recordWithActor(user.getId(), normalizedEmail, "ACCOUNT_RECOVERED", "USER", user.getId(), Map.of());
        return buildAuthSessionResult(user, profile, null, false, rawRefreshToken);
    }

    @Transactional
    public List<String> rotateRecoveryCodes(UUID userId, RotateRecoveryCodesRequest req) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new UnauthorizedException("User not found."));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("INVALID_CURRENT_PASSWORD", "Current password is incorrect.");
        }
        recoveryCodeRepository.invalidateAllUnusedForUser(userId);
        List<String> codes = generateAndStoreRecoveryCodes(userId);
        auditService.recordWithActor(userId, user.getNormalizedEmail(), "RECOVERY_CODES_ROTATED", "USER", userId, Map.of());
        return codes;
    }

    @Transactional
    public void verifyEmail(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new BadRequestException("Verification token is required.");
        }
        String hash = TokenHashUtil.sha256Hex(rawToken.trim());
        User user = userRepository.findByEmailVerificationTokenHash(hash)
            .orElseThrow(() -> new BadRequestException("INVALID_TOKEN", "Verification link is invalid or already used."));
        if (user.getEmailVerificationExpiresAt() == null || Instant.now().isAfter(user.getEmailVerificationExpiresAt())) {
            throw new BadRequestException("TOKEN_EXPIRED", "Verification token has expired. Request a new verification link.");
        }
        user.setEmailVerified(true);
        user.setVerificationToken(null, null);
        userRepository.save(user);
        auditService.recordWithActor(user.getId(), user.getNormalizedEmail(), "EMAIL_VERIFIED", "USER", user.getId(), Map.of());
    }

    public boolean resendVerification(SynergiaUserPrincipal principal, String clientIp) {
        rateLimiter.checkLimit("auth-verify-email", principal.userId().toString(), 5, Duration.ofMinutes(15));
        String rawVerificationToken = TokenHashUtil.generateOpaqueToken(32);
        User updatedUser = executeInTx(() -> {
            User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new UnauthorizedException("User not found."));
            if (user.isEmailVerified()) {
                return null;
            }
            user.setVerificationToken(
                TokenHashUtil.sha256Hex(rawVerificationToken),
                Instant.now().plus(Duration.ofHours(24))
            );
            return userRepository.save(user);
        });
        if (updatedUser == null) {
            return false;
        }
        return sendVerificationIfAvailable(updatedUser, rawVerificationToken);
    }

    private List<String> generateAndStoreRecoveryCodes(UUID userId) {
        List<String> plaintext = new ArrayList<>(RECOVERY_CODE_COUNT);
        List<RecoveryCode> entities = new ArrayList<>(RECOVERY_CODE_COUNT);
        for (int i = 0; i < RECOVERY_CODE_COUNT; i++) {
            String raw = TokenHashUtil.generateRecoveryCode();
            plaintext.add(raw);
            String hash = hashRecoveryCode(userId, TokenHashUtil.normalizeRecoveryCode(raw));
            entities.add(new RecoveryCode(UUID.randomUUID(), userId, hash));
        }
        recoveryCodeRepository.saveAll(entities);
        return plaintext;
    }

    private String hashRecoveryCode(UUID userId, String normalizedCode) {
        return TokenHashUtil.sha256Hex(userId.toString() + ":" + normalizedCode);
    }

    private String createRefreshSession(UUID userId, UUID familyId, String clientIp, String userAgent) {
        String rawRefreshToken = TokenHashUtil.generateOpaqueToken(48);
        RefreshSession session = new RefreshSession(
            UUID.randomUUID(),
            userId,
            familyId,
            TokenHashUtil.sha256Hex(rawRefreshToken),
            Instant.now().plusSeconds(properties.jwt().refreshExpirationSeconds()),
            truncate(userAgent, 255),
            safeKey(clientIp)
        );
        refreshSessionRepository.save(session);
        return rawRefreshToken;
    }

    private boolean enqueueVerificationIfAvailable(User user, String rawToken) {
        if (!emailDeliveryService.isEmailDeliveryAvailable() || outboxEventRepository == null) {
            return false;
        }
        outboxEventRepository.save(new OutboxEvent(
            UUID.randomUUID(),
            "SEND_EMAIL",
            verificationEmailPayload(user, rawToken)
        ));
        return true;
    }

    private boolean sendVerificationIfAvailable(User user, String rawToken) {
        if (!emailDeliveryService.isEmailDeliveryAvailable()) {
            return false;
        }
        Map<String, Object> payload = verificationEmailPayload(user, rawToken);
        String subject = String.valueOf(payload.get("subject"));
        String body = String.valueOf(payload.get("body"));
        var res = emailDeliveryService.sendTransactionalEmail(user.getEmail(), subject, body);
        if (!res.delivered() && !"SKIPPED_UNCONFIGURED".equals(res.status()) && outboxEventRepository != null) {
            outboxEventRepository.save(new OutboxEvent(
                UUID.randomUUID(),
                "SEND_EMAIL",
                payload
            ));
        }
        return res.delivered();
    }

    private Map<String, Object> verificationEmailPayload(User user, String rawToken) {
        String origin = properties.mail() != null && properties.mail().frontendOrigin() != null
            ? properties.mail().frontendOrigin()
            : "http://localhost:5173";
        String verifyUrl = origin + "/verify-email?token=" + rawToken;
        String subject = "Verify your SYNERGIA email address";
        String body = "Confirm your email address for SYNERGIA by opening:\n\n" + verifyUrl + "\n\nThis link expires in 24 hours.";
        return Map.of("to", user.getEmail(), "subject", subject, "body", body);
    }

    private <T> T executeInTx(Supplier<T> action) {
        if (transactionTemplate == null) {
            return action.get();
        }
        return transactionTemplate.execute(_ -> action.get());
    }

    private AuthSessionResult buildAuthSessionResult(
        User user,
        UserProfile profile,
        List<String> recoveryCodes,
        boolean emailSent,
        String rawRefreshToken
    ) {
        long tokenVersion = userAuthStateService != null ? userAuthStateService.currentTokenVersion(user.getId()) : 0L;
        String accessToken = jwtService.issueAccessToken(
            user.getId(), user.getNormalizedEmail(), user.getPlatformRole(), tokenVersion
        );
        long remainingCodes = recoveryCodeRepository.countByUserIdAndUsedAtIsNull(user.getId());
        AuthUserSummary summary = new AuthUserSummary(
            user.getId(),
            user.getEmail(),
            profile.getUsername(),
            profile.getDisplayName(),
            user.getPlatformRole(),
            user.isEmailVerified(),
            remainingCodes
        );
        AuthResponse response = new AuthResponse(
            accessToken,
            properties.jwt().accessExpirationSeconds(),
            summary,
            recoveryCodes,
            emailSent
        );
        return new AuthSessionResult(response, rawRefreshToken);
    }

    private void validatePasswordStrength(String password) {
        if (password == null || password.length() < 10) {
            throw new BadRequestException("WEAK_PASSWORD", "Password must be at least 10 characters long.");
        }
        boolean hasUpper = password.chars().anyMatch(Character::isUpperCase);
        boolean hasLower = password.chars().anyMatch(Character::isLowerCase);
        boolean hasDigit = password.chars().anyMatch(Character::isDigit);
        if (!hasUpper || !hasLower || !hasDigit) {
            throw new BadRequestException(
                "WEAK_PASSWORD",
                "Password must contain at least one uppercase letter, one lowercase letter, and one number."
            );
        }
    }

    private String generateUniqueUsername(String displayName) {
        String base = displayName.toLowerCase(Locale.ROOT)
            .replaceAll("[^a-z0-9]+", "-")
            .replaceAll("(^-|-$)", "");
        if (base.isBlank()) {
            base = "builder";
        }
        if (base.length() > 40) {
            base = base.substring(0, 40);
        }
        String candidate = base;
        int attempt = 0;
        while (profileRepository.existsByUsername(candidate)) {
            attempt++;
            String suffix = attempt < 10 ? "-" + attempt : "-" + UUID.randomUUID().toString().substring(0, 6);
            candidate = base + suffix;
        }
        return candidate;
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private String safeKey(String ip) {
        return TokenHashUtil.sha256Hex(ip != null ? ip : "unknown");
    }

    private void revokeActiveAccessAndStreams(UUID userId, String reason) {
        if (userAuthStateService != null) {
            userAuthStateService.revokeAllAccessTokens(userId);
        }
        if (realtimeSessionRegistry != null) {
            realtimeSessionRegistry.disconnectUser(userId, reason);
        }
    }

    private static String initDummyPasswordHash(PasswordEncoder encoder) {
        if (encoder != null) {
            String encoded = encoder.encode("Synergia-Dummy-Constant-Time-Probe-9f8e7d!");
            if (encoded != null && !encoded.isBlank()) {
                return encoded;
            }
        }
        return "$dummy$constant-time-verification-placeholder";
    }

    private String truncate(String s, int max) {
        if (s == null) return null;
        return s.length() <= max ? s : s.substring(0, max);
    }
}
