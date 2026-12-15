package com.synergia.platform.common.exception;

import org.springframework.http.HttpStatus;

public class RateLimitExceededException extends ApiException {
    private static final long serialVersionUID = 1L;
    public RateLimitExceededException(String message) {
        super(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMIT_EXCEEDED", message);
    }
}
