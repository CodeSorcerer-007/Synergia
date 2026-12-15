package com.synergia.platform.common.exception;

import com.synergia.platform.common.config.CorrelationIdFilter;
import java.net.URI;
import java.util.List;
import org.jspecify.annotations.NonNull;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    public record FieldErrorDetail(String field, String message) {}

    @ExceptionHandler(ApiException.class)
    ProblemDetail handleApiException(ApiException ex, WebRequest request) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(ex.getStatus(), ex.getMessage());
        pd.setType(URI.create("https://synergia.platform/errors/" + ex.getCode().toLowerCase().replace('_', '-')));
        pd.setTitle(ex.getStatus().getReasonPhrase());
        pd.setProperty("code", ex.getCode());
        pd.setProperty("traceId", currentTraceId());
        return pd;
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
        @NonNull MethodArgumentNotValidException ex,
        @NonNull HttpHeaders headers,
        @NonNull HttpStatusCode status,
        @NonNull WebRequest request
    ) {
        List<FieldErrorDetail> fieldErrors = ex.getBindingResult().getFieldErrors().stream()
            .map(this::toFieldErrorDetail)
            .toList();
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "One or more fields are invalid.");
        pd.setType(URI.create("https://synergia.platform/errors/validation"));
        pd.setTitle("Validation failed");
        pd.setProperty("code", "VALIDATION_ERROR");
        pd.setProperty("fieldErrors", fieldErrors);
        pd.setProperty("traceId", currentTraceId());
        return ResponseEntity.badRequest().body(pd);
    }

    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(
        @NonNull HandlerMethodValidationException ex,
        @NonNull HttpHeaders headers,
        @NonNull HttpStatusCode status,
        @NonNull WebRequest request
    ) {
        List<FieldErrorDetail> fieldErrors = ex.getParameterValidationResults().stream()
            .flatMap(r -> r.getResolvableErrors().stream()
                .map(err -> new FieldErrorDetail(
                    r.getMethodParameter().getParameterName() != null
                        ? r.getMethodParameter().getParameterName()
                        : "parameter",
                    err.getDefaultMessage() != null ? err.getDefaultMessage() : "Invalid value"
                )))
            .toList();
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Invalid request parameters.");
        pd.setType(URI.create("https://synergia.platform/errors/validation"));
        pd.setTitle("Validation failed");
        pd.setProperty("code", "VALIDATION_ERROR");
        pd.setProperty("fieldErrors", fieldErrors);
        pd.setProperty("traceId", currentTraceId());
        return ResponseEntity.badRequest().body(pd);
    }

    @Override
    protected ResponseEntity<Object> handleMaxUploadSizeExceededException(
        @NonNull MaxUploadSizeExceededException ex,
        @NonNull HttpHeaders headers,
        @NonNull HttpStatusCode status,
        @NonNull WebRequest request
    ) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(
            HttpStatus.CONTENT_TOO_LARGE,
            "Uploaded file exceeds the maximum allowed size."
        );
        pd.setType(URI.create("https://synergia.platform/errors/payload-too-large"));
        pd.setTitle("File too large");
        pd.setProperty("code", "FILE_TOO_LARGE");
        pd.setProperty("traceId", currentTraceId());
        return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE).body(pd);
    }

    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    ProblemDetail handleOptimisticLock(ObjectOptimisticLockingFailureException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(
            HttpStatus.CONFLICT,
            "This record was updated by another user. Refresh and try again."
        );
        pd.setType(URI.create("https://synergia.platform/errors/stale-data"));
        pd.setTitle("Concurrent modification conflict");
        pd.setProperty("code", "STALE_DATA");
        pd.setProperty("traceId", currentTraceId());
        return pd;
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ProblemDetail handleDataIntegrity(DataIntegrityViolationException ex) {
        log.warn("Data integrity violation [traceId={}]: {}", currentTraceId(), ex.getMostSpecificCause().getMessage());
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(
            HttpStatus.CONFLICT,
            "Operation conflicts with an existing record or constraint."
        );
        pd.setType(URI.create("https://synergia.platform/errors/conflict"));
        pd.setTitle("Conflict");
        pd.setProperty("code", "DATA_CONFLICT");
        pd.setProperty("traceId", currentTraceId());
        return pd;
    }

    @ExceptionHandler(AccessDeniedException.class)
    ProblemDetail handleAccessDenied(AccessDeniedException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(
            HttpStatus.FORBIDDEN,
            "You do not have permission to perform this action."
        );
        pd.setType(URI.create("https://synergia.platform/errors/forbidden"));
        pd.setTitle("Forbidden");
        pd.setProperty("code", "FORBIDDEN");
        pd.setProperty("traceId", currentTraceId());
        return pd;
    }

    @ExceptionHandler(AuthenticationException.class)
    ProblemDetail handleAuthentication(AuthenticationException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(
            HttpStatus.UNAUTHORIZED,
            "Authentication is required."
        );
        pd.setType(URI.create("https://synergia.platform/errors/unauthorized"));
        pd.setTitle("Unauthorized");
        pd.setProperty("code", "UNAUTHORIZED");
        pd.setProperty("traceId", currentTraceId());
        return pd;
    }

    @ExceptionHandler(Exception.class)
    ProblemDetail handleUnexpected(Exception ex) {
        String traceId = currentTraceId();
        log.error("Unhandled server exception [traceId={}]", traceId, ex);
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(
            HttpStatus.INTERNAL_SERVER_ERROR,
            "An unexpected internal error occurred. Reference traceId if reporting."
        );
        pd.setType(URI.create("https://synergia.platform/errors/internal"));
        pd.setTitle("Internal Server Error");
        pd.setProperty("code", "INTERNAL_ERROR");
        pd.setProperty("traceId", traceId);
        return pd;
    }

    private FieldErrorDetail toFieldErrorDetail(FieldError err) {
        return new FieldErrorDetail(
            err.getField(),
            err.getDefaultMessage() != null ? err.getDefaultMessage() : "Invalid value"
        );
    }

    private String currentTraceId() {
        String id = MDC.get(CorrelationIdFilter.TRACE_ID_KEY);
        return id != null ? id : "unknown";
    }
}
