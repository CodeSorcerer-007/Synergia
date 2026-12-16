package com.synergia.platform.common.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.synergia.platform.user.repository.UserRepository;
import java.time.Duration;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

/**
 * Maintains low-latency live user status, role, and monotonic token-version state so
 * deactivations, restrictions, password changes, and role updates take effect immediately
 * instead of waiting for JWT access-token expiration.
 */
@Service
public class UserAuthStateService {

    private static final Logger log = LoggerFactory.getLogger(UserAuthStateService.class);
    private static final String REDIS_TV_PREFIX = "auth:tv:";
    private static final Duration TOKEN_VERSION_TTL = Duration.ofHours(2);

    public record UserAuthState(UUID userId, String email, String platformRole, String status) {
        public boolean isActive() {
            return "ACTIVE".equals(status);
        }
    }

    private final UserRepository userRepository;
    private final StringRedisTemplate redisTemplate;

    private final Cache<UUID, UserAuthState> stateCache = Caffeine.newBuilder()
        .maximumSize(20_000)
        .expireAfterWrite(Duration.ofSeconds(30))
        .build();

    private final Cache<UUID, AtomicLong> localTokenVersions = Caffeine.newBuilder()
        .maximumSize(20_000)
        .expireAfterWrite(TOKEN_VERSION_TTL)
        .build();

    public UserAuthStateService(
        UserRepository userRepository,
        ObjectProvider<StringRedisTemplate> redisProvider
    ) {
        this.userRepository = userRepository;
        this.redisTemplate = redisProvider.getIfAvailable();
    }

    public Optional<UserAuthState> findCurrentState(UUID userId) {
        if (userId == null) {
            return Optional.empty();
        }
        UserAuthState cached = stateCache.getIfPresent(userId);
        if (cached != null) {
            return Optional.of(cached);
        }
        return userRepository.findById(userId).map(user -> {
            UserAuthState fresh = new UserAuthState(
                user.getId(),
                user.getNormalizedEmail(),
                user.getPlatformRole() != null ? user.getPlatformRole() : "USER",
                user.getStatus() != null ? user.getStatus() : "ACTIVE"
            );
            stateCache.put(userId, fresh);
            return fresh;
        });
    }

    public long currentTokenVersion(UUID userId) {
        if (userId == null) {
            return 0L;
        }
        if (redisTemplate != null) {
            try {
                String raw = redisTemplate.opsForValue().get(REDIS_TV_PREFIX + userId);
                if (raw != null) {
                    return Long.parseLong(raw);
                }
            } catch (Exception ex) {
                log.debug("Valkey/Redis unavailable reading token version; using local cache: {}", ex.getMessage());
            }
        }
        AtomicLong local = localTokenVersions.getIfPresent(userId);
        return local != null ? local.get() : 0L;
    }

    public boolean isTokenVersionValid(UUID userId, Long claimVersion) {
        long minVersion = currentTokenVersion(userId);
        long actualVersion = claimVersion != null ? claimVersion : 0L;
        return actualVersion >= minVersion;
    }

    /**
     * Evicts cached user status/role so role promotions/demotions take effect on the very next request.
     */
    public void evictUserState(UUID userId) {
        if (userId != null) {
            stateCache.invalidate(userId);
        }
    }

    /**
     * Evicts cached user state and bumps the user's token version so all previously issued
     * JWT access tokens are immediately rejected without affecting newly issued tokens.
     */
    public long revokeAllAccessTokens(UUID userId) {
        if (userId == null) {
            return 0L;
        }
        stateCache.invalidate(userId);
        if (redisTemplate != null) {
            try {
                long next = redisTemplate.opsForValue().increment(REDIS_TV_PREFIX + userId);
                redisTemplate.expire(REDIS_TV_PREFIX + userId, TOKEN_VERSION_TTL);
                AtomicLong local = localTokenVersions.get(userId, _ -> new AtomicLong(0L));
                if (local != null) {
                    local.accumulateAndGet(next, (cur, val) -> Math.max(cur, val));
                }
                return next;
            } catch (Exception ex) {
                log.debug("Valkey/Redis unavailable bumping token version; using local cache: {}", ex.getMessage());
            }
        }
        AtomicLong local = localTokenVersions.get(userId, _ -> new AtomicLong(0L));
        return local != null ? local.incrementAndGet() : 1L;
    }
}
