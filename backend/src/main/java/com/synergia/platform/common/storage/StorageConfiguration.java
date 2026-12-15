package com.synergia.platform.common.storage;

import com.synergia.platform.common.config.AppProperties;
import java.nio.file.Path;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
public class StorageConfiguration {

    @Bean
    FileStorageAdapter fileStorageAdapter(AppProperties properties) {
        var storage = properties.storage();
        if (storage == null || storage.mode() == null) {
            return new DisabledFileStorageAdapter();
        }
        String mode = storage.mode().trim().toLowerCase();
        return switch (mode) {
            case "local" -> new LocalFileStorageAdapter(Path.of(storage.localRoot()));
            case "r2" -> new S3CompatibleStorageAdapter(storage.r2());
            default -> new DisabledFileStorageAdapter();
        };
    }
}
