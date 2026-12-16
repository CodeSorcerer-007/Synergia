package com.synergia.platform.common.storage;

import com.synergia.platform.common.exception.ApiException;
import java.io.InputStream;
import java.util.Optional;
import org.springframework.http.HttpStatus;

public class DisabledFileStorageAdapter implements FileStorageAdapter {

    @Override
    public String providerName() {
        return "disabled";
    }

    @Override
    public boolean isEnabled() {
        return false;
    }

    @Override
    public StoredObjectMetadata store(String objectKey, String contentType, long sizeBytes, InputStream content) {
        throw new ApiException(
            HttpStatus.SERVICE_UNAVAILABLE,
            "STORAGE_NOT_CONFIGURED",
            "Binary file uploads are disabled because no persistent object storage is configured. Use external links or configure S3-compatible (Backblaze B2 / Cloudflare R2) or local storage."
        );
    }

    @Override
    public InputStream openStream(String objectKey) {
        throw new ApiException(
            HttpStatus.SERVICE_UNAVAILABLE,
            "STORAGE_NOT_CONFIGURED",
            "File storage is currently disabled."
        );
    }

    @Override
    public Optional<String> createSignedDownloadUrl(String objectKey, String downloadFilename) {
        return Optional.empty();
    }

    @Override
    public void delete(String objectKey) {
        throw new ApiException(
            HttpStatus.SERVICE_UNAVAILABLE,
            "STORAGE_NOT_CONFIGURED",
            "File storage is currently disabled."
        );
    }
}
