# SYNERGIA Architecture

## System Topology

SYNERGIA runs as a **package-by-feature modular monolith** backed by PostgreSQL (`ddl-auto=validate` + Flyway schema migrations) paired with a React 19 Vite SPA.

```
[ React 19 + Vite SPA (Vercel: synergia-zeta.vercel.app) ]
    ├── REST JSON (/api/v1/*) + SSE (/api/v1/notifications/stream)  ──(Vercel /api rewrite)──▶  [ Render API ]
    └── STOMP WebSocket (wss://synergia-api.onrender.com/ws)         ──(Direct TLS WS)────────▶  [ Render API ]

[ Spring Boot 4.2 API (Java 25 Virtual Threads · synergia-api.onrender.com) ]
    ├── auth          : Argon2id/Bcrypt passwords, JWT access tokens, rotating HttpOnly refresh sessions, recovery codes
    ├── user          : Builder profiles, skills taxonomy, availability, data export & deactivation
    ├── organization  : Sponsoring orgs, RBAC (OWNER/ADMIN/CHALLENGE_MANAGER/MEMBER), dashboard analytics
    ├── challenge     : Draft -> Pending Review -> Published -> Paused/Closed/Archived + 100%-weighted rubric
    ├── application   : Submit -> Shortlist / Clarify -> Accept (atomic team+workspace tx) / Reject / Withdraw
    ├── team          : Team formation, invite codes, single-team-per-challenge enforcement, deterministic matching
    ├── workspace     : Milestones, List/Kanban tasks, history, discussions, research notes, ADR decisions
    ├── attachment    : Pluggable FileStorageAdapter (local / s3 / none) with magic-byte & UTF-8 text verification
    ├── submission    : Versioned deliverables, evaluator assignment, rubric scoring, blind review, finalization
    ├── impact        : Searchable/filterable solutions registry, baseline metrics, confirmation, contribution ledger
    ├── moderation    : Confidential reporting, authorized appeal workflow (APPEALED status), challenge queue, audit log
    └── notification  : Persisted in-app feed, category preferences, real-time SSE + transactional outbox email
```

## Production Deployment & Networking
- **Frontend (`https://synergia-zeta.vercel.app`)**: Served as a static Vite SPA via Vercel (`frontend/vercel.json` and `infrastructure/deployment/vercel.json`), using `React.lazy` route-level splitting, lazy-loaded `OrgApplicationFunnelChart` analytics (`charts-vendor` isolated from non-org routes), modular page/workspace slices (`pages/landing/*`, `pages/admin/*`, `pages/challenge-editor/*`, `pages/org/*`, `pages/settings/*`, `components/workspace/plan/*`, `DeliverablesTab`, `EvaluationTab`, `ImpactTab`), and Rollup vendor chunking (`react-vendor`, `radix-vendor`, `charts-vendor`, `realtime-vendor`, `icons-vendor`) with immutable asset caching headers on `/assets/*`.
- **API Rewrite, Realtime & WebSockets**: `/api/:path*` rewrites transparently to `https://synergia-api.onrender.com/api/:path*` so `SameSite=Lax` refresh cookies operate as first-party cookies. `client.js` coordinates token refresh across browser tabs via `navigator.locks` + `BroadcastChannel`, tracks active slow requests cleanly, and `AuthProvider` renews single-use SSE notification tickets with exponential backoff on reconnect. Because Vercel static rewrites do not proxy WebSocket upgrades, `WorkspacePage` uses `resolveWsBrokerUrl()` (`VITE_WS_URL`, `wss://synergia-api.onrender.com/ws` on `*.vercel.app`, or `${wsProto}//${window.location.host}/ws` locally) and guards `@stomp/stompjs` `beforeConnect` ticket fetching cleanly. `RealtimeSessionRegistry` tracks live STOMP sessions and SSE emitters for immediate revocation when a user loses team/org access or is deactivated.
- **Reverse Proxy Trust**: `server.forward-headers-strategy` defaults to `none` and switches to `native` in [render.yaml](../infrastructure/deployment/render.yaml), paired with `ClientIpResolver` (`SYNERGIA_PROXY_TRUSTED_HOPS=1` in production, `0` locally) so Vercel -> Render proxy hops resolve the true client IP right-to-left while blocking client-supplied `X-Forwarded-For` spoofing.
- **CORS & WebSocket Origins**: Production defaults in `application-prod.properties` and `render.yaml` explicitly authorize `https://synergia-zeta.vercel.app` via `setAllowedOriginPatterns` (`SYNERGIA_CORS_ALLOWED_ORIGINS`, `SYNERGIA_WS_ALLOWED_ORIGINS`, `SYNERGIA_FRONTEND_ORIGIN`).

## Storage & Runtime Modularity
- **PostgreSQL 17/18**: Authoritative state for users, organizations, challenges, workspaces, submissions, audit logs, and outbox events across Flyway migrations `V1`–`V4` (`pg_trgm` trigram GIN indexes, `solutions` FTS GIN index, FK/sort indexes, and Indian `INR` / `Asia/Kolkata` catalog defaults) alongside batched N+1 query loading across applications, teams, organizations, and submissions.
- **Transaction & Outbox Resilience**: `AuthService` executes Argon2id hashing and transactional registration emails outside database transactions via `TransactionTemplate` with `OutboxEvent` fallback (`FOR UPDATE SKIP LOCKED`), and `OutboxProcessor` inspects `DeliveryResult` to schedule exponential retries rather than silently dropping failed emails.
- **Caching & Rate Limiting**: Optional Valkey/Redis (`synergia.redis.enabled=true`) with automatic in-process Caffeine fallback (`RateLimiterService`, `CacheConfig`).
- **Storage & Seeding**: `FileStorageAdapter` supports `local` filesystem (`./uploads`), `s3` (Cloudflare R2 / S3-compatible via AWS SDK v2), or `none` (clean capability downgrade). `PlatformCatalogSeedSupport` loads structured catalog fixtures from `classpath:seed/catalog-seed.json` (`CatalogSeedDefinitions`) to back both `DevSeedInitializer` (`@Profile("dev")`, interactive quick-fill accounts) and `ShowcaseCatalogInitializer` (`synergia.showcase.enabled=true`, idempotent non-loginable catalog seeding for empty production databases). Workspace collaboration is split cleanly across `WorkspacePlanningService`, `WorkspaceDiscussionService`, `WorkspaceKnowledgeService`, and `WorkspaceEventPublisher`, while challenge DTO assembly and validation are separated into `ChallengeMapper` and `ChallengeValidator`.
- **Email Delivery**: Optional `smtp` (Mailpit) or `resend` adapter via transactional `OutboxProcessor`; defaults to `none` with 8 single-use account recovery codes displayed once on registration.
