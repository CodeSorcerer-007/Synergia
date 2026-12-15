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
- **Frontend (`https://synergia-zeta.vercel.app`)**: Served as a static Vite SPA via Vercel (`frontend/vercel.json` and `infrastructure/deployment/vercel.json`), using `React.lazy` route-level splitting and Rollup vendor chunking (`react-vendor`, `radix-vendor`, `charts-vendor`, `realtime-vendor`, `icons-vendor`) with immutable asset caching headers on `/assets/*`.
- **API Rewrite & WebSockets**: `/api/:path*` rewrites transparently to `https://synergia-api.onrender.com/api/:path*` so `SameSite=Lax` refresh cookies operate as first-party cookies. Because Vercel static rewrites do not proxy WebSocket upgrades, `WorkspacePage` connects directly to `VITE_WS_URL` (defaulting to `wss://synergia-api.onrender.com/ws` on `*.vercel.app` origins and `${wsProto}//${window.location.host}/ws` locally).
- **Reverse Proxy Trust**: `server.forward-headers-strategy` defaults to `none` and switches to `native` in [render.yaml](../infrastructure/deployment/render.yaml), letting Tomcat's `RemoteIpValve` trust only internal proxy hops instead of client-supplied `X-Forwarded-For` headers.
- **CORS & WebSocket Origins**: Production defaults in `application-prod.properties` and `render.yaml` explicitly authorize `https://synergia-zeta.vercel.app` via `setAllowedOriginPatterns` (`SYNERGIA_CORS_ALLOWED_ORIGINS`, `SYNERGIA_WS_ALLOWED_ORIGINS`, `SYNERGIA_FRONTEND_ORIGIN`).

## Storage & Runtime Modularity
- **PostgreSQL 17/18**: Authoritative state for users, organizations, challenges, workspaces, submissions, audit logs, and outbox events.
- **Transactional Outbox Locking**: `OutboxEventRepository.lockNextPendingBatch()` uses PostgreSQL `FOR UPDATE SKIP LOCKED` inside `OutboxProcessor` so concurrent instances never double-process pending email events.
- **Caching & Rate Limiting**: Optional Valkey/Redis (`synergia.redis.enabled=true`) with automatic in-process Caffeine fallback (`RateLimiterService`, `CacheConfig`).
- **File Storage**: `FileStorageAdapter` supports `local` filesystem (`./uploads`), `s3` (Cloudflare R2 / S3-compatible via AWS SDK v2), or `none` (clean capability downgrade).
- **Email Delivery**: Optional `smtp` (Mailpit) or `resend` adapter via transactional `OutboxProcessor`; defaults to `none` with 8 single-use account recovery codes displayed once on registration.
