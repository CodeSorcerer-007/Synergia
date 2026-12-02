# SYNERGIA Architecture

## System Topology

SYNERGIA runs as a **package-by-feature modular monolith** backed by PostgreSQL (`ddl-auto=validate` + Flyway schema migrations) paired with a React 19 Vite SPA.

```
[ React 19 + Vite SPA ]
    │  REST JSON (/api/v1/*) + SSE (/api/v1/notifications/stream) + STOMP (/ws)
    ▼
[ Spring Boot 4.2 API (Java 25 Virtual Threads) ]
    ├── auth          : Argon2id/Bcrypt passwords, JWT access tokens, rotating HttpOnly refresh sessions, recovery codes
    ├── user          : Builder profiles, skills taxonomy, availability, data export & deactivation
    ├── organization  : Sponsoring orgs, RBAC (OWNER/ADMIN/CHALLENGE_MANAGER/MEMBER), dashboard analytics
    ├── challenge     : Draft -> Pending Review -> Published -> Paused/Closed/Archived + 100%-weighted rubric
    ├── application   : Submit -> Shortlist / Clarify -> Accept (atomic team+workspace tx) / Reject / Withdraw
    ├── team          : Team formation, invite codes, deterministic skill/interest/availability matching
    ├── workspace     : Milestones, List/Kanban tasks, history, discussions, research notes, ADR decisions
    ├── attachment    : Pluggable FileStorageAdapter (local / s3 / none) with magic-byte MIME verification
    ├── submission    : Versioned deliverables, evaluator assignment, rubric scoring, blind review, finalization
    ├── impact        : Solutions registry, baseline-referenced metrics, publisher confirmation, contribution ledger
    ├── moderation    : Confidential reporting, appeal handling, challenge queue, audit log
    └── notification  : Persisted in-app feed, category preferences, real-time SSE + optional email outbox
```

## Storage & Runtime Modularity
- **PostgreSQL 17/18**: Authoritative state for users, organizations, challenges, workspaces, submissions, audit logs, and outbox events.
- **Caching & Rate Limiting**: Optional Valkey/Redis (`synergia.redis.enabled=true`) with automatic in-process Caffeine fallback (`RateLimiterService`, `CacheConfig`).
- **File Storage**: `FileStorageAdapter` supports `local` filesystem (`./uploads`), `s3` (Cloudflare R2 / S3-compatible via AWS SDK v2), or `none` (clean capability downgrade).
- **Email Delivery**: Optional `smtp` (Mailpit) or `resend` adapter via transactional `OutboxProcessor`; defaults to `none` with 8 single-use account recovery codes displayed once on registration.
