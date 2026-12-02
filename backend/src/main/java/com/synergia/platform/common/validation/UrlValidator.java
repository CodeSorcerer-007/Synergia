package com.synergia.platform.common.validation;

import com.synergia.platform.common.exception.BadRequestException;
import java.net.URI;

public final class UrlValidator {

    private UrlValidator() {}

    public static String requireSafeHttpUrl(String rawUrl, String fieldLabel) {
        if (rawUrl == null || rawUrl.isBlank()) {
            return null;
        }
        String trimmed = rawUrl.trim();
        try {
            URI uri = URI.create(trimmed);
            String scheme = uri.getScheme();
            if (scheme == null || (!"https".equalsIgnoreCase(scheme) && !"http".equalsIgnoreCase(scheme))) {
                throw new BadRequestException(fieldLabel + " must use http:// or https://");
            }
            if (uri.getHost() == null || uri.getHost().isBlank()) {
                throw new BadRequestException(fieldLabel + " must contain a valid host.");
            }
            return trimmed;
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException(fieldLabel + " is not a valid URL.");
        }
    }
}
