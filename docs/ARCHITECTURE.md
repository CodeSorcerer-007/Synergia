# SYNERGIA Architecture

## System Topology

SYNERGIA runs as a **package-by-feature modular monolith** backed by PostgreSQL (`ddl-auto=validate` + Flyway schema migrations `V1`–`V6`) paired with a React 19 Vite SPA.

```mermaid
flowchart LR
    subgraph Client["Browser (React 19 + Vite SPA)"]
        UI["Pages & Workspace UI\n(Tailwind CSS v4, Radix UI,\nTanStack Query, Framer Motion)"]
        Sync["Cross-Tab Session Sync\n(navigator.locks + BroadcastChannel)"]
        Recharts["Lazy Analytics\n(Recharts)"]
    end

    subgraph Vercel["Vercel Hobby Edge (synergia-zeta.vercel.app)"]
        SPA["Static Assets (/assets/* immutable)\nCSP, HSTS, X-Frame-Options"]
        Rewrite["/api/* First-Party Rewrite"]
    end

    subgraph Render["Render Web Service (synergia-api.onrender.com)"]
        API["Spring Boot 4.2 · Java 25 Virtual Threads\nREST /api/v1/* + RFC 9457 ProblemDetail"]
        Sec["Spring Security + JwtAuthFilter\nArgon2id · Rotating Refresh · Origin Guard"]
        RT["STOMP WebSocket (/ws) + SSE (/notifications/stream)\nSingle-Use Tickets · RealtimeSessionRegistry"]
        Outbox["Transactional Outbox Processor\n(FOR UPDATE SKIP LOCKED)"]
        Cache["Rate Limiter & Auth State Cache\n(Valkey/Redis or Caffeine Fallback)"]
    end

    subgraph Data["Persistence & Pluggable Adapters"]
        PG[("PostgreSQL 17/18\n41 Tables · Flyway V1–V6 · GIN")]
        Storage["FileStorageAdapter\n(local disk / S3-B2-R2 / disabled)"]
        Mail["EmailDeliveryService\n(Resend / Mailpit SMTP / disabled)"]
    end

    UI --> SPA
    UI -- "REST JSON + HttpOnly Cookie + SSE" --> Rewrite
    Rewrite --> Sec
    UI -- "Direct TLS STOMP WS (wss://)" --> RT
    Sec --> API
    API --> PG
    API --> Cache
    API --> Storage
    API --> Outbox
    Outbox --> Mail
    API --> RT
```

## Backend Modular Monolith (`com.synergia.platform`)

- **`auth`**: Argon2id password hashing (with BCrypt upgrade support), short-lived HS256 JWTs, rotating `HttpOnly` refresh cookies with `PESSIMISTIC_WRITE` row locking and reuse detection, 8 one-time recovery codes, `Origin` allowlist verification on cookie-authenticated endpoints, and single-use WebSocket/SSE tickets.
- **`user`**: Builder profiles, skill taxonomy, availability, portfolio links, profile visibility (`PUBLIC` / `MEMBERS_ONLY` / `PRIVATE`), personal JSON data export, and instant account deactivation.
- **`organization`**: Sponsoring organizations, role-based access (`OWNER`, `ADMIN`, `CHALLENGE_MANAGER`, `MEMBER`), invitation lifecycle, and application funnel analytics.
- **`challenge`**: Lifecycle (`DRAFT` → `PENDING_REVIEW` → `PUBLISHED` → `PAUSED` / `CLOSED` / `ARCHIVED`), 100%-weighted rubric criteria, visibility scopes (`PUBLIC` / `ORGANIZATION` / `INVITE_ONLY`), and optional moderator pre-approval.
- **`application`**: Application submission, visibility & capacity enforcement, shortlisting, clarification Q&A, atomic acceptance (provisions team + private workspace in one transaction), rejection, and withdrawal.
- **`team`**: Team formation, 12-character CSPRNG invite codes, single-team-per-challenge enforcement, rate-limited invite-code joining, and deterministic skill-based matching (`MatchingService`).
- **`workspace`**: Private team execution split across `WorkspaceCollaborationService`, `WorkspacePlanningService` (milestones, tasks with optimistic locking, history), `WorkspaceDiscussionService` (scoped `@mentions`), `WorkspaceKnowledgeService` (research library, ADR decisions with flush-safe superseding), and `WorkspaceEventPublisher` (after-commit STOMP broadcasts).
- **`attachment`**: Pluggable `FileStorageAdapter` (`local` / S3-compatible Backblaze B2 & Cloudflare R2 via `r2` mode / `disabled`) with magic-byte + extension-to-MIME cross-validation, UTF-8/NUL text inspection, after-commit storage deletion, and rollback blob cleanup.
- **`submission` / `evaluation`**: Versioned deliverables, late-submission extension justification, evaluator assignment, bidirectional blind evaluation masking, rubric scoring, revision requests, and finalization.
- **`impact`**: Public Impact Registry with full-text + trigram search, baseline metrics, publisher confirmation (blocked on showcase records), and privacy-respecting contribution ledger with dispute workflow.
- **`moderation`**: Confidential safety reporting across 6 target types, owner appeal workflow (`APPEALED` state), challenge review queue, platform-admin-only audit logs, and peer-moderator/admin restriction protection.
- **`notification`**: Persisted in-app feed (with field-length clamping), category channel preferences, after-commit SSE push (capped at 5 emitters per user), and transactional outbox email delivery.

## Frontend SPA Architecture (`frontend/src`)

- **Core Stack**: React 19 (pure JavaScript `.js`/`.jsx`), React Router v7, Vite 7, Tailwind CSS v4 (`@tailwindcss/vite`, `class-variance-authority`, `clsx`, `tailwind-merge`), Radix UI (`avatar`, `dialog`, `dropdown-menu`, `slot`, `switch`, `tabs`, `tooltip`), TanStack Query v5, React Hook Form + Zod v4, Framer Motion, Recharts, Lucide React, `@stomp/stompjs`, ESLint 9, Prettier, Vitest, Testing Library, Playwright.
- **Code Splitting & Performance**: Route-level `React.lazy`/`Suspense` across all major views (including the `/presentation` animated 7-slide viewer and fullscreen theater mode), lazy-loaded `OrgApplicationFunnelChart` (`charts-vendor` isolated from non-org routes), explicit Rollup vendor chunks (`react-vendor`, `radix-vendor`, `charts-vendor`, `motion-vendor`, `realtime-vendor`, `icons-vendor`), and immutable asset caching on `/assets/*`.
- **Networking & Realtime**:
  - Vercel `/api/:path*` rewrites transparently to `https://synergia-api.onrender.com/api/:path*` so `SameSite=Lax` refresh cookies operate as first-party cookies.
  - `client.js` coordinates token refresh across tabs via `navigator.locks` + `BroadcastChannel` and fetches authenticated `/attachments/{id}/download-access` metadata so S3/Backblaze B2 downloads open directly via presigned URLs without cross-origin CSP `connect-src` failures, while local disk attachments stream through the origin proxy with transparent 401 refresh retries.
  - `WorkspacePage` connects `@stomp/stompjs` via `resolveWsBrokerUrl()` only after workspace authorization succeeds, using single-use `POST /api/v1/auth/ws-ticket` tokens.
  - `AuthProvider` maintains SSE notification streams with single-use tickets and exponential backoff on reconnect.

## Database & Runtime Modularity

- **PostgreSQL 17/18 (Flyway `V1`–`V6`)**:
  - `V1__init_schema.sql`: 41 normalized core tables and foreign keys.
  - `V2__taxonomy_defaults.sql`: Challenge categories and curated skill taxonomy.
  - `V3__search_and_performance_indexes.sql`: `pg_trgm` trigram GIN indexes, `solutions` FTS GIN index, and FK/sort indexes.
  - `V4__indian_inr_localization.sql`: `INR` / `Asia/Kolkata` catalog defaults.
  - `V5__polish_catalog_slugs_and_copy.sql`: Catalog slug & copy alignment, legacy demo link cleanup, and metric typography normalization.
  - `V6__showcase_provenance_and_performance_indexes.sql`: Explicit `is_showcase` provenance columns across `organizations`, `challenges`, `teams`, `workspaces`, `solutions`, and `contribution_records`; clears hardcoded public invite codes on showcase teams; adds 14 composite/partial indexes including partial unique challenge-wide evaluator assignment enforcement.
- **Reverse Proxy Trust**: `server.forward-headers-strategy` defaults to `none` locally and switches to `native` in [render.yaml](../infrastructure/deployment/render.yaml), paired with `ClientIpResolver` (`SYNERGIA_PROXY_TRUSTED_HOPS=1` in production, `0` locally).
- **Showcase vs. Dev Seeding**: `PlatformCatalogSeedSupport` loads normalized fixtures from `classpath:seed/catalog-seed.json` to power `DevSeedInitializer` (`@Profile("dev")`) and `ShowcaseCatalogInitializer` (`synergia.showcase.enabled=true`). All seeded showcase entities are explicitly flagged `is_showcase = true` in PostgreSQL and visibly labeled across the UI.
- **Caching & Email Fallbacks**: Optional Valkey/Redis with automatic in-process Caffeine fallback; optional Mailpit SMTP or Resend HTTP API (explicit 5s connect / 10s read timeouts) with zero-cost `none` default backed by 8 recovery codes.
