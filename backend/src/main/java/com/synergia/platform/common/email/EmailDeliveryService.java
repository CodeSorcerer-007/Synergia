package com.synergia.platform.common.email;

import com.synergia.platform.common.config.AppProperties;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class EmailDeliveryService {

    private static final Logger log = LoggerFactory.getLogger(EmailDeliveryService.class);

    private final AppProperties properties;
    private final EmailDeliveryLogRepository logRepository;
    private final JavaMailSender mailSender;
    private final RestClient restClient;

    public EmailDeliveryService(
        AppProperties properties,
        EmailDeliveryLogRepository logRepository,
        ObjectProvider<JavaMailSender> mailSenderProvider,
        RestClient.Builder restClientBuilder
    ) {
        this.properties = properties;
        this.logRepository = logRepository;
        this.mailSender = mailSenderProvider.getIfAvailable();
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(java.time.Duration.ofSeconds(5));
        requestFactory.setReadTimeout(java.time.Duration.ofSeconds(10));
        this.restClient = restClientBuilder
            .requestFactory(requestFactory)
            .baseUrl("https://api.resend.com")
            .build();
    }

    public String effectiveMode() {
        if (properties.mail() == null || properties.mail().mode() == null) {
            return "none";
        }
        String mode = properties.mail().mode().trim().toLowerCase();
        if ("resend".equals(mode) && !isResendConfigured()) {
            return "none";
        }
        if ("smtp".equals(mode) && mailSender == null) {
            return "none";
        }
        return mode;
    }

    public boolean isEmailDeliveryAvailable() {
        return !"none".equals(effectiveMode());
    }

    public DeliveryResult sendTransactionalEmail(String recipientEmail, String subject, String bodyText) {
        String mode = effectiveMode();
        if ("none".equals(mode)) {
            logRepository.save(new EmailDeliveryLog(
                UUID.randomUUID(),
                recipientEmail,
                truncate(subject, 200),
                "none",
                "SKIPPED_UNCONFIGURED",
                "Email provider is not configured; notification remains available in-app.",
                Instant.now()
            ));
            return new DeliveryResult(false, "none", "SKIPPED_UNCONFIGURED");
        }

        if ("smtp".equals(mode)) {
            try {
                SimpleMailMessage msg = new SimpleMailMessage();
                msg.setFrom(defaultFrom());
                msg.setTo(recipientEmail);
                msg.setSubject(subject);
                msg.setText(bodyText);
                mailSender.send(msg);
                logRepository.save(new EmailDeliveryLog(
                    UUID.randomUUID(), recipientEmail, truncate(subject, 200), "smtp", "SENT", null, Instant.now()
                ));
                return new DeliveryResult(true, "smtp", "SENT");
            } catch (Exception ex) {
                log.warn("SMTP email delivery failed; continuing without failing workflow: {}", ex.getMessage());
                logRepository.save(new EmailDeliveryLog(
                    UUID.randomUUID(), recipientEmail, truncate(subject, 200), "smtp", "FAILED", truncate(ex.getMessage(), 500), Instant.now()
                ));
                return new DeliveryResult(false, "smtp", "FAILED");
            }
        }

        try {
            restClient.post()
                .uri("/emails")
                .header("Authorization", "Bearer " + properties.mail().resendApiKey())
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                    "from", properties.mail().fromEmail(),
                    "to", new String[] { recipientEmail },
                    "subject", subject,
                    "text", bodyText
                ))
                .retrieve()
                .toBodilessEntity();
            logRepository.save(new EmailDeliveryLog(
                UUID.randomUUID(), recipientEmail, truncate(subject, 200), "resend", "SENT", null, Instant.now()
            ));
            return new DeliveryResult(true, "resend", "SENT");
        } catch (Exception ex) {
            log.warn("Resend delivery failed (quota or network); continuing cleanly: {}", ex.getMessage());
            logRepository.save(new EmailDeliveryLog(
                UUID.randomUUID(), recipientEmail, truncate(subject, 200), "resend", "FAILED", truncate(ex.getMessage(), 500), Instant.now()
            ));
            return new DeliveryResult(false, "resend", "FAILED");
        }
    }

    private boolean isResendConfigured() {
        var m = properties.mail();
        return m != null && m.resendApiKey() != null && !m.resendApiKey().isBlank()
            && m.fromEmail() != null && !m.fromEmail().isBlank();
    }

    private String defaultFrom() {
        var m = properties.mail();
        return (m != null && m.fromEmail() != null && !m.fromEmail().isBlank())
            ? m.fromEmail()
            : "no-reply@synergia.local";
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max);
    }

    public record DeliveryResult(boolean delivered, String provider, String status) {}
}
