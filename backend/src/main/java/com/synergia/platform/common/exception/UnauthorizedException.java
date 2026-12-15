package com.synergia.platform.common.exception;

import org.springframework.http.HttpStatus;

public class UnauthorizedException extends ApiException {
    private static final long serialVersionUID = 1L;
    public UnauthorizedException(String message) {
        super(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", message);
    }
}
