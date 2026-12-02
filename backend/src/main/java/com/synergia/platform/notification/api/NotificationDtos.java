package com.synergia.platform.notification.api;

import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public final class NotificationDtos {

    private NotificationDtos() {}

    public record NotificationResponse(
        UUID id,
        String category,
        String title,
        String body,
        String actionUrl,
        Map<String, Object> metadata,
        Instant readAt,
        Instant createdAt
    ) {}

    public record NotificationFeedResponse(
        com.synergia.platform.common.pagination.PageResponse<NotificationResponse> notifications,
        long unreadCount
    ) {}

    public record NotificationPreferenceItem(
        String category,
        boolean inAppEnabled,
        boolean emailEnabled
    ) {}

    public record UpdatePreferenceRequest(
        @NotBlank String category,
        boolean inAppEnabled,
        boolean emailEnabled
    ) {}
}
