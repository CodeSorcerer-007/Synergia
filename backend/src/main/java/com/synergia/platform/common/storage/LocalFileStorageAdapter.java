package com.synergia.platform.common.storage;

import com.synergia.platform.common.exception.ApiException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Optional;
import org.springframework.http.HttpStatus;

public class LocalFileStorageAdapter implements FileStorageAdapter {

    private final Path rootDir;

    public LocalFileStorageAdapter(Path rootDir) {
        this.rootDir = rootDir.toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootDir);
        } catch (IOException ex) {
            throw new IllegalStateException("Cannot initialize local storage directory: " + this.rootDir, ex);
        }
    }

    @Override
    public String providerName() {
        return "local";
    }

    @Override
    public boolean isEnabled() {
        return true;
    }

    @Override
    public StoredObjectMetadata store(String objectKey, String contentType, long sizeBytes, InputStream content) {
        Path target = resolveSafe(objectKey);
        try {
            Files.createDirectories(target.getParent());
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            try (DigestInputStream dis = new DigestInputStream(content, digest)) {
                long copied = Files.copy(dis, target, StandardCopyOption.REPLACE_EXISTING);
                String sha256 = HexFormat.of().formatHex(digest.digest());
                return new StoredObjectMetadata(objectKey, providerName(), copied, sha256);
            }
        } catch (IOException | NoSuchAlgorithmException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "STORAGE_WRITE_FAILED", "Could not store uploaded file.");
        }
    }

    @Override
    public InputStream openStream(String objectKey) {
        Path target = resolveSafe(objectKey);
        if (!Files.exists(target)) {
            throw new ResourceNotFoundException("Attachment file not found.");
        }
        try {
            return Files.newInputStream(target);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "STORAGE_READ_FAILED", "Could not read attachment file.");
        }
    }

    @Override
    public Optional<String> createSignedDownloadUrl(String objectKey, String downloadFilename) {
        return Optional.empty();
    }

    @Override
    public void delete(String objectKey) {
        Path target = resolveSafe(objectKey);
        try {
            Files.deleteIfExists(target);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "STORAGE_DELETE_FAILED", "Could not delete file.");
        }
    }

    private Path resolveSafe(String objectKey) {
        Path resolved = rootDir.resolve(objectKey).normalize();
        if (!resolved.startsWith(rootDir)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_STORAGE_KEY", "Invalid storage key.");
        }
        return resolved;
    }
}
