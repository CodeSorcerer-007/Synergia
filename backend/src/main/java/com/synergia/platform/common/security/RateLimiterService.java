package com.synergia.platform.common.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.synergia.platform.common.exception.RateLimitExceededException;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

@Service
public class RateLimiterService {

    private static final Logger log = LoggerFactory.getLogger(RateLimiterService.class);

    private final StringRedisTemplate redisTemplate;
    private final Cache<String, WindowCounter> localCounters = Caffeine.newBuilder()
        .maximumSize(20_000)
        .expireAfterWrite(Duration.ofMinutes(15))
        .build();

    public RateLimiterService(ObjectProvider<StringRedisTemplate> redisProvider) {
        this.redisTemplate = redisProvider.getIfAvailable();
    }

    public void checkLimit(String bucket, String key, int maxAttempts, Duration window) {
        String composedKey = "rl:" + bucket + ":" + key;
        if (redisTemplate != null) {
            try {
                long count = redisTemplate.opsForValue().increment(composedKey);
                if (count == 1L) {
                    redisTemplate.expire(composedKey, window);
                }
                if (count > maxAttempts) {
                    throw new RateLimitExceededException("Too many requests. Please wait before trying again.");
                }
                return;
            } catch (RateLimitExceededException ex) {
                throw ex;
            } catch (Exception ex) {
                log.debug("Valkey/Redis unavailable for rate limiting; using local fallback: {}", ex.getMessage());
            }
        }

        long now = System.currentTimeMillis();
        long windowMillis = window.toMillis();
        WindowCounter counter = localCounters.get(composedKey, _ -> new WindowCounter(now));
        if (counter == null) {
            return;
        }
        int current = counter.incrementAndCheck(now, windowMillis);
        if (current > maxAttempts) {
            throw new RateLimitExceededException("Too many requests. Please wait before trying again.");
        }
    }

    public void resetLimit(String bucket, String key) {
        String composedKey = "rl:" + bucket + ":" + key;
        if (redisTemplate != null) {
            try {
                redisTemplate.delete(composedKey);
            } catch (Exception ex) {
                log.debug("Valkey/Redis unavailable when clearing rate limit key: {}", ex.getMessage());
            }
        }
        localCounters.invalidate(composedKey);
    }

    private static final class WindowCounter {
        private volatile long windowStartMs;
        private final AtomicInteger count = new AtomicInteger(0);

        WindowCounter(long nowMs) {
            this.windowStartMs = nowMs;
        }

        synchronized int incrementAndCheck(long nowMs, long windowMs) {
            if (nowMs - windowStartMs >= windowMs) {
                windowStartMs = nowMs;
                count.set(0);
            }
            return count.incrementAndGet();
        }
    }
}
