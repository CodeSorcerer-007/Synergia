package com.synergia.platform.notification.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "notifications")
public class Notification {

    @Id
    private UUID id;

    @Column(name = "recipient_id", nullable = false)
    private UUID recipientId;

    @Column(nullable = false, length = 48)
    private String category;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 600)
    private String body;

    @Column(name = "action_url", length = 512)
    private String actionUrl;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    private Map<String, Object> metadata;

    @Column(name = "read_at")
    private Instant readAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Notification() {}

    public Notification(
        UUID id,
        UUID recipientId,
        String category,
        String title,
        String body,
        String actionUrl,
        Map<String, Object> metadata
    ) {
        this.id = id;
        this.recipientId = recipientId;
        this.category = category;
        this.title = clamp(title, 200);
        this.body = clamp(body, 600);
        this.actionUrl = actionUrl != null && actionUrl.length() > 512 ? actionUrl.substring(0, 512) : actionUrl;
        this.metadata = metadata != null ? metadata : Map.of();
        this.createdAt = Instant.now();
    }

    private static String clamp(String value, int maxLen) {
        if (value == null) return "";
        if (value.length() <= maxLen) return value;
        return value.substring(0, Math.max(0, maxLen - 3)) + "...";
    }

    public UUID getId() { return id; }
    public UUID getRecipientId() { return recipientId; }
    public String getCategory() { return category; }
    public String getTitle() { return title; }
    public String getBody() { return body; }
    public String getActionUrl() { return actionUrl; }
    public Map<String, Object> getMetadata() { return metadata; }
    public Instant getReadAt() { return readAt; }
    public Instant getCreatedAt() { return createdAt; }

    public void markRead() {
        if (this.readAt == null) {
            this.readAt = Instant.now();
        }
    }
}
