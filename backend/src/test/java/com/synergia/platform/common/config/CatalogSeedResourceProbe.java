package com.synergia.platform.common.config;

import com.synergia.platform.common.config.CatalogSeedDefinitions.CatalogSeedBundle;

public class CatalogSeedResourceProbe {
    public CatalogSeedBundle load(PlatformCatalogSeedSupport support) {
        return support.loadCatalogBundle();
    }
}
