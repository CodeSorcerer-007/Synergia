package com.synergia.platform.common.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.synergia.platform.common.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private final AppProperties properties;
    private final JwtEncoder jwtEncoder;
    private final JwtDecoder jwtDecoder;

    public JwtService(AppProperties properties) {
        this.properties = properties;
        byte[] keyBytes = deriveSecretBytes(properties.jwt().secret());
        SecretKey secretKey = new SecretKeySpec(keyBytes, "HmacSHA256");
        this.jwtEncoder = new NimbusJwtEncoder(new ImmutableSecret<>(secretKey));
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(secretKey)
            .macAlgorithm(MacAlgorithm.HS256)
            .build();
        OAuth2TokenValidator<Jwt> validator = new DelegatingOAuth2TokenValidator<>(
            new JwtTimestampValidator(),
            new JwtIssuerValidator(properties.jwt().issuer())
        );
        decoder.setJwtValidator(validator);
        this.jwtDecoder = decoder;
    }

    public JwtDecoder decoder() {
        return jwtDecoder;
    }

    public String issueAccessToken(UUID userId, String normalizedEmail, String platformRole) {
        return issueAccessToken(userId, normalizedEmail, platformRole, 0L);
    }

    public String issueAccessToken(UUID userId, String normalizedEmail, String platformRole, long tokenVersion) {
        Instant now = Instant.now();
        Instant exp = now.plusSeconds(properties.jwt().accessExpirationSeconds());
        JwtClaimsSet claims = JwtClaimsSet.builder()
            .issuer(properties.jwt().issuer())
            .issuedAt(now)
            .expiresAt(exp)
            .subject(userId.toString())
            .id(UUID.randomUUID().toString())
            .claim("email", normalizedEmail)
            .claim("platformRole", platformRole)
            .claim("roles", List.of(platformRole))
            .claim("tv", tokenVersion)
            .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    public Jwt decodeAndValidate(String token) {
        return jwtDecoder.decode(token);
    }

    private byte[] deriveSecretBytes(String secret) {
        String effective = (secret == null || secret.isBlank())
            ? "synergia-test-fallback-key-minimum-32-bytes-length"
            : secret;
        byte[] raw = effective.getBytes(StandardCharsets.UTF_8);
        if (raw.length >= 32) {
            return raw;
        }
        byte[] padded = new byte[32];
        System.arraycopy(raw, 0, padded, 0, raw.length);
        return padded;
    }
}
