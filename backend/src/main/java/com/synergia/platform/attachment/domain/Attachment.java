package com.synergia.platform.attachment.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "attachments")
public class Attachment {

    @Id
    private UUID id;

    @Column(name = "storage_key", nullable = false, unique = true)
    private String storageKey;

    @Column(name = "storage_provider", nullable = false, length = 32)
    private String storageProvider;

    @Column(name = "display_filename", nullable = false)
    private String displayFilename;

    @Column(name = "mime_type", nullable = false, length = 120)
    private String mimeType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(nullable = false, length = 64)
    private String sha256;

    @Column(name = "uploader_id", nullable = false)
    private UUID uploaderId;

    @Column(name = "resource_type", nullable = false, length = 32)
    private String resourceType;

    @Column(name = "resource_id", nullable = false)
    private UUID resourceId;

    @Column(nullable = false, length = 32)
    private String visibility = "WORKSPACE";

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Attachment() {}

    public Attachment(
        UUID id,
        String storageKey,
        String storageProvider,
        String displayFilename,
        String mimeType,
        long sizeBytes,
        String sha256,
        UUID uploaderId,
        String resourceType,
        UUID resourceId,
        String visibility
    ) {
        this.id = id;
        this.storageKey = storageKey;
        this.storageProvider = storageProvider;
        this.displayFilename = displayFilename;
        this.mimeType = mimeType;
        this.sizeBytes = sizeBytes;
        this.sha256 = sha256;
        this.uploaderId = uploaderId;
        this.resourceType = resourceType;
        this.resourceId = resourceId;
        this.visibility = visibility != null ? visibility : "WORKSPACE";
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getStorageKey() { return storageKey; }
    public String getStorageProvider() { return storageProvider; }
    public String getDisplayFilename() { return displayFilename; }
    public String getMimeType() { return mimeType; }
    public long getSizeBytes() { return sizeBytes; }
    public String getSha256() { return sha256; }
    public UUID getUploaderId() { return uploaderId; }
    public String getResourceType() { return resourceType; }
    public UUID getResourceId() { return resourceId; }
    public String getVisibility() { return visibility; }
    public Instant getCreatedAt() { return createdAt; }
}
