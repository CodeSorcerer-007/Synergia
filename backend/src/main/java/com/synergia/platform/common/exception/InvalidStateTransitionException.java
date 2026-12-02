package com.synergia.platform.common.exception;

import org.springframework.http.HttpStatus;

public class InvalidStateTransitionException extends ApiException {
    public InvalidStateTransitionException(String message) {
        super(HttpStatus.UNPROCESSABLE_ENTITY, "INVALID_STATE_TRANSITION", message);
    }
}
