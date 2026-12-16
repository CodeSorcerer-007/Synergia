package com.synergia.platform.common.config;

import com.synergia.platform.common.email.EmailDeliveryService;
import com.synergia.platform.common.storage.FileStorageAdapter;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/system")
public class SystemCapabilitiesController {

    private final AppProperties properties;
    private final FileStorageAdapter storageAdapter;
    private final EmailDeliveryService emailDeliveryService;

    public SystemCapabilitiesController(
        AppProperties properties,
        FileStorageAdapter storageAdapter,
        EmailDeliveryService emailDeliveryService
    ) {
        this.properties = properties;
        this.storageAdapter = storageAdapter;
        this.emailDeliveryService = emailDeliveryService;
    }

    public record CapabilitiesResponse(
        boolean uploadsEnabled,
        String storageProvider,
        long maxFileSizeBytes,
        boolean emailEnabled,
        String emailProvider,
        boolean redisEnabled,
        boolean demoAccountsEnabled,
        boolean showcaseCatalogEnabled,
        boolean paymentsEnabled
    ) {}

    @GetMapping("/capabilities")
    public CapabilitiesResponse capabilities() {
        return new CapabilitiesResponse(
            storageAdapter.isEnabled(),
            storageAdapter.providerName(),
            properties.storage() != null ? properties.storage().maxFileSizeBytes() : 10_485_760L,
            emailDeliveryService.isEmailDeliveryAvailable(),
            emailDeliveryService.effectiveMode(),
            properties.redis() != null && properties.redis().enabled(),
            properties.seed() != null && properties.seed().enabled(),
            properties.showcase() != null && properties.showcase().enabled(),
            false
        );
    }
}
