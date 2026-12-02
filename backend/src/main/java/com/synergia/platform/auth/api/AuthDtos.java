package com.synergia.platform.auth.api;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
        @NotBlank(message = "Display name is required.")
        @Size(min = 2, max = 120, message = "Display name must be between 2 and 120 characters.")
        String displayName,

        @NotBlank(message = "Email is required.")
        @Email(message = "Enter a valid email address.")
        @Size(max = 255)
        String email,

        @NotBlank(message = "Password is required.")
        @Size(min = 10, max = 128, message = "Password must be at least 10 characters.")
        String password,

        @AssertTrue(message = "You must accept the platform terms and conduct policy.")
        boolean termsAccepted
    ) {}

    public record LoginRequest(
        @NotBlank(message = "Email is required.")
        @Email(message = "Enter a valid email address.")
        String email,

        @NotBlank(message = "Password is required.")
        String password
    ) {}

    public record RecoverAccountRequest(
        @NotBlank(message = "Email is required.")
        @Email(message = "Enter a valid email address.")
        String email,

        @NotBlank(message = "Recovery code is required.")
        String recoveryCode,

        @NotBlank(message = "New password is required.")
        @Size(min = 10, max = 128, message = "New password must be at least 10 characters.")
        String newPassword
    ) {}

    public record ChangePasswordRequest(
        @NotBlank(message = "Current password is required.")
        String currentPassword,

        @NotBlank(message = "New password is required.")
        @Size(min = 10, max = 128, message = "New password must be at least 10 characters.")
        String newPassword
    ) {}

    public record RotateRecoveryCodesRequest(
        @NotBlank(message = "Current password is required to rotate recovery codes.")
        String currentPassword
    ) {}

    public record VerifyEmailRequest(
        @NotBlank(message = "Verification token is required.")
        String token
    ) {}

    public record AuthUserSummary(
        UUID userId,
        String email,
        String username,
        String displayName,
        String platformRole,
        boolean emailVerified,
        long remainingRecoveryCodes
    ) {}

    public record AuthResponse(
        String accessToken,
        long expiresInSeconds,
        AuthUserSummary user,
        List<String> recoveryCodes,
        boolean emailVerificationSent
    ) {}

    public record RecoveryCodesResponse(
        List<String> recoveryCodes
    ) {}

    public record WsTicketResponse(
        String ticket,
        long ttlSeconds
    ) {}
}
