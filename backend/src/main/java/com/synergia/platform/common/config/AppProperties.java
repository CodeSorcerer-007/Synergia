package com.synergia.platform.common.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "synergia")
public record AppProperties(
    SeedProperties seed,
    CorsProperties cors,
    WsProperties ws,
    JwtProperties jwt,
    CookieProperties cookie,
    RedisProperties redis,
    StorageProperties storage,
    MailProperties mail,
    ShowcaseProperties showcase
) {
    public record SeedProperties(boolean enabled) {}

    public record ShowcaseProperties(boolean enabled) {}

    public record CorsProperties(List<String> allowedOrigins) {}

    public record WsProperties(List<String> allowedOrigins) {}

    public record JwtProperties(
        String secret,
        String issuer,
        long accessExpirationSeconds,
        long refreshExpirationSeconds
    ) {}

    public record CookieProperties(boolean secure, String sameSite) {}

    public record RedisProperties(boolean enabled) {}

    public record StorageProperties(
        String mode,
        String localRoot,
        long maxFileSizeBytes,
        R2Properties r2
    ) {
        public record R2Properties(
            String endpoint,
            String bucket,
            String accessKeyId,
            String secretAccessKey,
            String region,
            long presignedTtlSeconds
        ) {}
    }

    public record MailProperties(
        String mode,
        String resendApiKey,
        String fromEmail,
        String frontendOrigin
    ) {}
}
