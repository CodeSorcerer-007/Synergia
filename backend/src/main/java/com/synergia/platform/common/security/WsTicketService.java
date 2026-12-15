package com.synergia.platform.common.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import java.time.Duration;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

@Service
public class WsTicketService {

    public record TicketPayload(UUID userId, String email, String platformRole) {}

    private final Cache<String, TicketPayload> tickets = Caffeine.newBuilder()
        .maximumSize(10_000)
        .expireAfterWrite(Duration.ofSeconds(60))
        .build();

    public String issueTicket(SynergiaUserPrincipal principal) {
        String ticket = TokenHashUtil.generateOpaqueToken(24);
        tickets.put(ticket, new TicketPayload(principal.userId(), principal.email(), principal.platformRole()));
        return ticket;
    }

    public Optional<TicketPayload> consumeTicket(String ticket) {
        if (ticket == null || ticket.isBlank()) {
            return Optional.empty();
        }
        @Nullable TicketPayload payload = tickets.asMap().remove(ticket);
        return Optional.ofNullable(payload);
    }
}
