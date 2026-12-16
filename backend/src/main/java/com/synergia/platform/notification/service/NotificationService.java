package com.synergia.platform.notification.service;

import com.synergia.platform.common.email.EmailDeliveryService;
import com.synergia.platform.common.events.OutboxEvent;
import com.synergia.platform.common.events.OutboxEventRepository;
import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.pagination.PageResponse;
import com.synergia.platform.notification.api.NotificationDtos.*;
import com.synergia.platform.notification.domain.Notification;
import com.synergia.platform.notification.domain.NotificationPreference;
import com.synergia.platform.notification.repository.NotificationPreferenceRepository;
import com.synergia.platform.notification.repository.NotificationRepository;
import com.synergia.platform.user.repository.UserRepository;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Service
public class NotificationService {

    public static final List<String> CATEGORIES = List.of(
        "APPLICATIONS",
        "INVITATIONS",
        "WORKSPACE_ACTIVITY",
        "EVALUATIONS",
        "MODERATION"
    );

    private final NotificationRepository notificationRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final UserRepository userRepository;
    private final OutboxEventRepository outboxEventRepository;
    private final EmailDeliveryService emailDeliveryService;
    private final Map<UUID, CopyOnWriteArrayList<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public NotificationService(
        NotificationRepository notificationRepository,
        NotificationPreferenceRepository preferenceRepository,
        UserRepository userRepository,
        OutboxEventRepository outboxEventRepository,
        EmailDeliveryService emailDeliveryService
    ) {
        this.notificationRepository = notificationRepository;
        this.preferenceRepository = preferenceRepository;
        this.userRepository = userRepository;
        this.outboxEventRepository = outboxEventRepository;
        this.emailDeliveryService = emailDeliveryService;
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public void notifyUser(
        UUID recipientId,
        String category,
        String title,
        String body,
        String actionUrl,
        Map<String, Object> metadata
    ) {
        NotificationPreference pref = preferenceRepository.findByUserIdAndCategory(recipientId, category)
            .orElse(new NotificationPreference(recipientId, category, true, false));

        if (pref.isInAppEnabled()) {
            Notification saved = notificationRepository.save(new Notification(
                UUID.randomUUID(),
                recipientId,
                category,
                title,
                body,
                actionUrl,
                metadata
            ));
            NotificationResponse dto = toDto(saved);
            if (TransactionSynchronizationManager.isSynchronizationActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        pushSse(recipientId, dto);
                    }
                });
            } else {
                pushSse(recipientId, dto);
            }
        }

        if (pref.isEmailEnabled() && emailDeliveryService.isEmailDeliveryAvailable()) {
            userRepository.findById(recipientId).ifPresent(user -> {
                if ("ACTIVE".equals(user.getStatus())) {
                    outboxEventRepository.save(new OutboxEvent(
                        UUID.randomUUID(),
                        "SEND_EMAIL",
                        Map.of(
                            "to", user.getEmail(),
                            "subject", "[SYNERGIA] " + title,
                            "body", body + (actionUrl != null ? "\n\nOpen: " + actionUrl : "")
                        )
                    ));
                }
            });
        }
    }

    @Transactional(readOnly = true)
    public NotificationFeedResponse listForUser(UUID userId, int page, int size) {
        return listForUser(userId, false, page, size);
    }

    @Transactional(readOnly = true)
    public NotificationFeedResponse listForUser(UUID userId, boolean unreadOnly, int page, int size) {
        int clampedSize = Math.min(Math.max(size, 1), 50);
        PageRequest pr = PageRequest.of(Math.max(page, 0), clampedSize);
        Page<Notification> result = unreadOnly
            ? notificationRepository.findByRecipientIdAndReadAtIsNullOrderByCreatedAtDesc(userId, pr)
            : notificationRepository.findByRecipientIdOrderByCreatedAtDesc(userId, pr);
        long unread = notificationRepository.countByRecipientIdAndReadAtIsNull(userId);
        return new NotificationFeedResponse(PageResponse.from(result.map(this::toDto)), unread);
    }

    @Transactional
    public NotificationResponse markRead(UUID userId, UUID notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
            .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        if (!notification.getRecipientId().equals(userId)) {
            throw new ForbiddenActionException("Cannot modify another user's notification.");
        }
        notification.markRead();
        notificationRepository.save(notification);
        return toDto(notification);
    }

    @Transactional
    public int markAllRead(UUID userId) {
        return notificationRepository.markAllReadForUser(userId);
    }

    @Transactional(readOnly = true)
    public List<NotificationPreferenceItem> getPreferences(UUID userId) {
        Map<String, NotificationPreference> existing = new ConcurrentHashMap<>();
        for (NotificationPreference p : preferenceRepository.findByUserId(userId)) {
            existing.put(p.getCategory(), p);
        }
        return CATEGORIES.stream()
            .map(cat -> {
                NotificationPreference p = existing.get(cat);
                return new NotificationPreferenceItem(
                    cat,
                    p == null || p.isInAppEnabled(),
                    p != null && p.isEmailEnabled()
                );
            })
            .toList();
    }

    @Transactional
    public List<NotificationPreferenceItem> updatePreference(UUID userId, UpdatePreferenceRequest req) {
        if (!CATEGORIES.contains(req.category())) {
            throw new ResourceNotFoundException("Unknown notification category: " + req.category());
        }
        NotificationPreference pref = preferenceRepository.findByUserIdAndCategory(userId, req.category())
            .orElseGet(() -> new NotificationPreference(userId, req.category(), true, false));
        pref.setInAppEnabled(req.inAppEnabled());
        pref.setEmailEnabled(req.emailEnabled());
        preferenceRepository.save(pref);
        return getPreferences(userId);
    }

    public SseEmitter registerEmitter(UUID userId) {
        SseEmitter emitter = new SseEmitter(180_000L);
        var userEmitters = emitters.computeIfAbsent(userId, _ -> new CopyOnWriteArrayList<>());
        while (userEmitters.size() >= 5) {
            SseEmitter oldest = userEmitters.remove(0);
            try {
                oldest.complete();
            } catch (Exception ignored) {
                // Best-effort eviction of oldest emitter when user opens > 5 streams
            }
        }
        userEmitters.add(emitter);
        emitter.onCompletion(() -> removeEmitter(userId, emitter));
        emitter.onTimeout(() -> removeEmitter(userId, emitter));
        emitter.onError(_ -> removeEmitter(userId, emitter));
        try {
            emitter.send(SseEmitter.event().name("connected").data("ok"));
        } catch (IOException ex) {
            removeEmitter(userId, emitter);
        }
        return emitter;
    }

    private void removeEmitter(UUID userId, SseEmitter emitter) {
        var list = emitters.get(userId);
        if (list != null) {
            list.remove(emitter);
            if (list.isEmpty()) {
                emitters.remove(userId, list);
            }
        }
    }

    public void closeEmittersForUser(UUID userId) {
        var list = emitters.remove(userId);
        if (list == null) {
            return;
        }
        for (SseEmitter emitter : list) {
            try {
                emitter.complete();
            } catch (Exception ignored) {
                // Best-effort closure on session revocation
            }
        }
    }

    private void pushSse(UUID userId, NotificationResponse dto) {
        var list = emitters.get(userId);
        if (list == null || list.isEmpty()) {
            return;
        }
        for (SseEmitter emitter : list) {
            try {
                emitter.send(SseEmitter.event().name("notification").data(dto));
            } catch (Exception ex) {
                removeEmitter(userId, emitter);
            }
        }
    }

    private NotificationResponse toDto(Notification n) {
        return new NotificationResponse(
            n.getId(),
            n.getCategory(),
            n.getTitle(),
            n.getBody(),
            n.getActionUrl(),
            n.getMetadata(),
            n.getReadAt(),
            n.getCreatedAt()
        );
    }
}
