package com.synergia.platform.common.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Seeds non-loginable public showcase records (organizations, challenges, workspaces, and
 * graduated solutions) on empty databases without creating predictable demo credentials.
 */
@Component
@Order(2)
@ConditionalOnProperty(name = "synergia.showcase.enabled", havingValue = "true")
public class ShowcaseCatalogInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ShowcaseCatalogInitializer.class);

    private final PlatformCatalogSeedSupport seedSupport;

    public ShowcaseCatalogInitializer(PlatformCatalogSeedSupport seedSupport) {
        this.seedSupport = seedSupport;
    }

    @Override
    public void run(ApplicationArguments args) {
        boolean seeded = seedSupport.seedCatalog(false, null);
        if (seeded) {
            log.info("Seeded non-loginable public showcase catalog.");
        }
    }
}
