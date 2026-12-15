package com.synergia.platform.common.config;

import java.nio.charset.StandardCharsets;
import org.jspecify.annotations.NonNull;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

@Component
public class ConfigurationValidator implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ConfigurationValidator.class);
    private final AppProperties properties;
    private final Environment environment;

    public ConfigurationValidator(AppProperties properties, Environment environment) {
        this.properties = properties;
        this.environment = environment;
    }

    @Override
    public void run(@NonNull ApplicationArguments args) {
        boolean isDev = environment.matchesProfiles("dev");
        String secret = properties.jwt() != null ? properties.jwt().secret() : null;
        if (secret == null || secret.isBlank() || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException(
                "SYNERGIA_JWT_SECRET must be configured with at least 32 bytes."
            );
        }
        if (!isDev && secret.contains("do-not-use-in-production")) {
            throw new IllegalStateException(
                "Development JWT secret placeholder must not be used outside the dev profile."
            );
        }
        if (!isDev && properties.seed() != null && properties.seed().enabled()) {
            throw new IllegalStateException(
                "Seed demo accounts and sample data cannot be enabled outside the dev profile."
            );
        }

        String storageMode = properties.storage() != null ? properties.storage().mode() : "disabled";
        if ("r2".equalsIgnoreCase(storageMode)) {
            var r2 = properties.storage().r2();
            if (r2 == null || isBlank(r2.endpoint()) || isBlank(r2.bucket())
                || isBlank(r2.accessKeyId()) || isBlank(r2.secretAccessKey())) {
                throw new IllegalStateException(
                    "SYNERGIA_STORAGE_MODE=r2 requires SYNERGIA_R2_ENDPOINT, BUCKET, ACCESS_KEY_ID, and SECRET_ACCESS_KEY."
                );
            }
        }
        log.info(
            "SYNERGIA configuration validated: storageMode={}, mailMode={}, redisEnabled={}, devSeed={}, showcaseSeed={}",
            storageMode,
            properties.mail() != null ? properties.mail().mode() : "none",
            properties.redis() != null && properties.redis().enabled(),
            properties.seed() != null && properties.seed().enabled(),
            properties.showcase() != null && properties.showcase().enabled()
        );
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
