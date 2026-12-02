package com.synergia.platform.common.storage;

import java.io.InputStream;
import java.util.Optional;

public interface FileStorageAdapter {

    String providerName();

    boolean isEnabled();

    StoredObjectMetadata store(String objectKey, String contentType, long sizeBytes, InputStream content);

    InputStream openStream(String objectKey);

    Optional<String> createSignedDownloadUrl(String objectKey, String downloadFilename);

    void delete(String objectKey);

    record StoredObjectMetadata(String storageKey, String provider, long sizeBytes, String sha256) {}
}
