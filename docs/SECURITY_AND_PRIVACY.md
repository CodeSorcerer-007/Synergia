# SYNERGIA Security & Privacy Model

## Authentication & Session Security
- **Password Hashing**: `DelegatingPasswordEncoder` defaulting to Spring Security `Argon2id`, with legacy BCrypt upgrade compatibility. Minimum 10-character password requirement enforced cleanly on DTOs and Zod forms.
- **Short-Lived Access Tokens**: Symmetric HS256 JWTs signed via Nimbus (`SYNERGIA_JWT_SECRET`, minimum 32 bytes enforced at startup by `ConfigurationValidator`), stored strictly in React memory—never `localStorage` or `sessionStorage`.
- **Rotating Refresh Cookies**: Opaque cryptographic tokens stored hashed (SHA-256) in `refresh_sessions` with `HttpOnly`, `SameSite=Lax`, and configurable `Secure` flag. Refresh replay triggers automatic family revocation (`revoked_reason = REUSE_DETECTED`).
- **One-Time Recovery Codes**: Eight `XXXXX-XXXXX` single-use codes generated on registration and rotation, hashed before storage, enabling password reset in zero-cost no-email deployments.
- **WebSocket & SSE Auth**: Single-use opaque short-lived tickets (`POST /api/v1/auth/ws-ticket`, 60s TTL) prevent putting bearer JWTs in query logs.

## Authorization & Data Isolation
- **Method + Service Enforcement**: Every sensitive endpoint enforces tenant, workspace, organization, or platform role ownership inside service boundaries via `WorkspaceAccessGuard` and role checks.
- **Private Workspace Isolation**: Workspaces, milestones, tasks, comments, research notes, decisions, and attachments deny access (`403 Forbidden`) to non-members and unauthorized users, preventing enumeration/ID guessing.
- **Evaluator Boundary**: Assigned evaluators may inspect workspace materials and score submissions, but receive `403` when attempting to mutate team tasks, milestones, comments, or uploads.
- **Organization RBAC**: Non-owners cannot self-promote to `OWNER` or demote/remove the final remaining `OWNER`.
- **Moderation & Reporter Privacy**: Safety reports record reporter IDs internally without exposing reporter identity to challenge authors or public listings; `PLATFORM_ADMIN` and `MODERATOR` privilege separation prevents non-admin moderators from editing user roles or organization verification.

## Input Validation & Safe Output
- **Upload Magic-Byte Verification**: `AttachmentService` verifies binary magic bytes against claimed MIME types before writing bytes, assigns randomized storage keys, sanitizes filenames, and serves downloads with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
- **URL Safety**: `UrlValidator` allows strictly `http://` and `https://` URLs with valid hosts (`javascript:`, `file:`, and `data:` rejected).
- **No Sensitive Log Leaks**: Actuator exposes only `/actuator/health` and `/actuator/info`; error responses use sanitized RFC 9457 `ProblemDetail` payloads with stack traces suppressed.
