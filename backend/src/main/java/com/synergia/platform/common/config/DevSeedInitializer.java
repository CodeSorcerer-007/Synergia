package com.synergia.platform.common.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Populates interactive local development accounts, organizations, challenges, workspaces,
 * submissions, solutions, and moderation items when running with the {@code dev} profile.
 */
@Component
@Order(1)
@Profile("dev")
@ConditionalOnProperty(name = "synergia.seed.enabled", havingValue = "true")
public class DevSeedInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevSeedInitializer.class);
    public static final String DEV_PASSWORD = "SynergiaDev2026!";

    private final PlatformCatalogSeedSupport seedSupport;

    public DevSeedInitializer(PlatformCatalogSeedSupport seedSupport) {
        this.seedSupport = seedSupport;
    }

    @Override
    public void run(ApplicationArguments args) {
        boolean seeded = seedSupport.seedCatalog(true, DEV_PASSWORD);
        if (seeded) {
            log.info("Seeded interactive dev catalog and demo accounts.");
        }
    }
}
