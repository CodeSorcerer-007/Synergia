package com.synergia.platform.notification.api;

import com.synergia.platform.common.exception.UnauthorizedException;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.security.UserAuthStateService;
import com.synergia.platform.common.security.WsTicketService;
import com.synergia.platform.notification.api.NotificationDtos.*;
import com.synergia.platform.notification.service.NotificationService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final WsTicketService wsTicketService;
    private final UserAuthStateService userAuthStateService;

    public NotificationController(
        NotificationService notificationService,
        WsTicketService wsTicketService,
        UserAuthStateService userAuthStateService
    ) {
        this.notificationService = notificationService;
        this.wsTicketService = wsTicketService;
        this.userAuthStateService = userAuthStateService;
    }

    @GetMapping
    public NotificationFeedResponse list(
        @RequestParam(defaultValue = "false") boolean unreadOnly,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return notificationService.listForUser(user.userId(), unreadOnly, page, size);
    }

    @PostMapping("/{notificationId}/read")
    public NotificationResponse markRead(@PathVariable UUID notificationId) {
        var user = SynergiaUserPrincipal.currentRequired();
        return notificationService.markRead(user.userId(), notificationId);
    }

    @PostMapping("/read-all")
    public Map<String, Object> markAllRead() {
        var user = SynergiaUserPrincipal.currentRequired();
        int updated = notificationService.markAllRead(user.userId());
        return Map.of("updated", updated);
    }

    @GetMapping("/preferences")
    public List<NotificationPreferenceItem> preferences() {
        var user = SynergiaUserPrincipal.currentRequired();
        return notificationService.getPreferences(user.userId());
    }

    @PatchMapping("/preferences")
    public List<NotificationPreferenceItem> updatePreference(@Valid @RequestBody UpdatePreferenceRequest req) {
        var user = SynergiaUserPrincipal.currentRequired();
        return notificationService.updatePreference(user.userId(), req);
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@RequestParam(required = false) String ticket) {
        var principal = SynergiaUserPrincipal.currentOptional();
        if (principal.isPresent()) {
            return notificationService.registerEmitter(principal.get().userId());
        }
        if (ticket != null) {
            var payload = wsTicketService.consumeTicket(ticket)
                .orElseThrow(() -> new UnauthorizedException("Invalid or expired stream ticket."));
            userAuthStateService.findCurrentState(payload.userId())
                .filter(UserAuthStateService.UserAuthState::isActive)
                .orElseThrow(() -> new UnauthorizedException("Account is not active."));
            return notificationService.registerEmitter(payload.userId());
        }
        throw new UnauthorizedException("Authentication is required for live notifications.");
    }
}
