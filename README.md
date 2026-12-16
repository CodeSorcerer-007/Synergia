# SYNERGIA

**Where real-world challenges meet builders and turn into accountable, verifiable solutions.**

SYNERGIA is a full-stack collaborative innovation platform that takes civic institutions, nonprofits, universities, and technical communities through the entire delivery lifecycle—from structured problem briefs and applicant triage to private real-time team workspaces, blind rubric evaluation, and a public Impact Registry with transparent verification provenance.

Live deployment: **[https://synergia-zeta.vercel.app](https://synergia-zeta.vercel.app)** (API: `https://synergia-api.onrender.com`)

---

## The Problem

Real-world collaborative problem solving breaks down at the handoffs:

- **Problem statements are vague** and lack explicit constraints, deliverables, or upfront scoring criteria.
- **Applicant triage happens in scattered spreadsheets**, disconnected from team formation and workspace onboarding.
- **Execution lacks private structure**, leaving teams without shared milestones, decision records, or access-controlled file delivery.
- **Outcomes lack honest provenance**, making it impossible for visitors to distinguish unverified claims or seeded demonstration data from publisher-confirmed results.

## What SYNERGIA Does

SYNERGIA replaces ad-hoc forms, chats, and spreadsheets with one integrated workflow:

```text
Problem Brief (100% Rubric)
  ──▶ Builder Discovery & Matching (Deterministic Skill Scoring)
  ──▶ Application Triage (Shortlist / Clarify / Atomic Accept)
  ──▶ Isolated Team Workspace (Milestones, Kanban, Live STOMP, ADRs, Validated Files)
  ──▶ Versioned Deliverable Submission (v1, Revision Loop, v2+)
  ──▶ Objective Rubric Evaluation (Optional Bidirectional Blind Review)
  ──▶ Public Impact Registry (Baseline Metrics, Provenance Tiers, Contributor Ledger)
```

---

## Application Preview

*All screenshots below were captured directly from the running SYNERGIA application.*

### Landing Experience — Light & Dark Themes

| Light Mode | Dark Mode |
| :---: | :---: |
| ![SYNERGIA Landing Light](docs/assets/screenshots/01-landing-light.png) | ![SYNERGIA Landing Dark](docs/assets/screenshots/02-landing-dark.png) |

### Challenge Directory & Structured Brief

| Challenge Directory with Showcase Disclosure | Challenge Detail & 100%-Weighted Rubric |
| :---: | :---: |
| ![Challenge Directory](docs/assets/screenshots/03-challenges-directory.png) | ![Challenge Detail](docs/assets/screenshots/04-challenge-detail.png) |

### Role-Tailored Dashboards

| Builder Dashboard | Organization Console & Application Funnel |
| :---: | :---: |
| ![Builder Dashboard](docs/assets/screenshots/05-builder-dashboard.png) | ![Organization Dashboard](docs/assets/screenshots/06-org-dashboard.png) |

### Private Team Workspace & Rubric Evaluation

| Workspace Milestones & Kanban Board (Live STOMP) | Rubric Evaluation Breakdown |
| :---: | :---: |
| ![Workspace Kanban](docs/assets/screenshots/07-workspace-kanban.png) | ![Workspace Evaluation](docs/assets/screenshots/08-workspace-evaluation.png) |

### Public Impact Registry & Mobile Experience

| Public Impact Registry (Provenance Tiers & Showcase Badges) | Mobile Challenge Directory (`390×844`) |
| :---: | :---: |
| ![Public Impact Registry](docs/assets/screenshots/09-impact-registry.png) | ![Mobile Challenge Directory](docs/assets/screenshots/10-mobile-challenges.png) |

For a narrated demo walkthrough and recording checklist, see [docs/WALKTHROUGH_GUIDE.md](docs/WALKTHROUGH_GUIDE.md). *(No pre-recorded video file is bundled in this repository.)*

---

## Major Features

- **Structured Challenge Publishing**: Multi-section problem specification, practical constraints, required skills, visibility controls (`PUBLIC`, `ORGANIZATION`, `INVITE_ONLY`), optional off-platform grant metadata, and 100%-weighted evaluation rubrics with 1-click rebalancing.
- **Deterministic Matching & Application Triage**: Explainable skill and interest scoring (`MatchingService`), shortlisting, back-and-forth clarification threads, participant capacity enforcement, and atomic acceptance that provisions a team and private workspace in a single transaction.
- **Private Real-Time Team Workspaces**: Strict server-side membership isolation (`403 Forbidden` to outsiders), milestones with automatic completion percentages, List & Kanban task views (with optimistic locking and keyboard/touch status controls), scoped `@mention` discussions, research library, Architecture Decision Records (ADRs), and live STOMP WebSocket updates.
- **Magic-Byte Validated File Delivery**: Pluggable storage (`local` disk, S3-compatible Backblaze B2 / Cloudflare R2 via AWS SDK S3, or `disabled`), binary magic-byte and extension-to-MIME cross-validation, strict UTF-8 text checks, authenticated download-access URL resolution (`/attachments/{id}/download-access`), and rollback-safe blob management.
- **Versioned Deliverables & Bidirectional Blind Evaluation**: Teams submit versioned packages (`v1`, `v2+`), evaluators score each criterion with live weighted totals, and blind evaluation masks team/submitter identities from evaluators while masking evaluator identities (`Blind Evaluator #N`) from team members.
- **Public Impact Registry & Contributor Attribution**: Full-text and trigram search, baseline-to-result impact metrics, explicit verification tiers (`Platform Verified`, `Publisher Confirmed`, `Evidence Attached`, `Self Reported`), contributor dispute handling, and database-enforced showcase separation.
- **Security, Moderation & Privacy Controls**: Argon2id password hashing, constant-time login checks, rotating `HttpOnly` refresh cookies with `Origin` validation and token-reuse family revocation, 8 one-time recovery codes, live JWT/WebSocket/SSE revocation, confidential safety reporting with owner appeals, JSON data export, and profile visibility controls.

---

## User Roles

| Role | Primary Capabilities |
| :--- | :--- |
| **Public Visitor** | Browse open challenges, inspect rubrics, search the Public Impact Registry, view public organization/builder profiles. |
| **Builder / Contributor** | Maintain profile, skills, availability, and portfolio links; receive deterministic challenge recommendations; apply to challenges; collaborate on tasks, discussions, ADRs, and files. |
| **Team Lead** | Invite collaborators (`CONTRIBUTOR` / `MENTOR`), share/manage team invite codes, submit deliverable versions, and graduate accepted work to the Impact Registry. |
| **Organization Owner / Admin / Challenge Manager** | Manage organization profile and member roles, draft/publish/pause/close challenges, triage applicants, assign evaluators, finalize submissions, and confirm real solution outcomes. |
| **Assigned Evaluator** | Inspect assigned workspaces and deliverables (with blind masking when enabled), submit criterion-level rubric scores, and request revisions without mutating team work. |
| **Moderator** | Triage `PENDING_REVIEW` challenges and confidential safety reports (`OPEN`, `APPEALED`, `ESCALATED`, `RESOLVED`) without accessing platform-admin-only user governance or audit logs. |
| **Platform Admin** | Full oversight across organization verification, user roles/account restrictions (with last-admin protection), platform verification tiers, and immutable audit logs. |

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser["React 19 + Vite SPA"]
        UI["UI & Workspace Views\n(Tailwind CSS v4, Radix UI,\nTanStack Query, Framer Motion)"]
        Sync["Cross-Tab Session Sync\n(navigator.locks + BroadcastChannel)"]
    end

    subgraph Edge["Vercel Hobby (synergia-zeta.vercel.app)"]
        Static["Static Bundle (/assets/*)\nStrict CSP & Security Headers"]
        Proxy["/api/* First-Party Rewrite"]
    end

    subgraph Backend["Render Web Service (synergia-api.onrender.com)"]
        Sec["Spring Security · JWT · Origin Guard"]
        API["Spring Boot 4.2 · Java 25\nModular Monolith (/api/v1/*)"]
        RT["STOMP WebSocket (/ws) + SSE\nSingle-Use Tickets · Live Revocation"]
        Outbox["Transactional Outbox\n(FOR UPDATE SKIP LOCKED)"]
        Cache["Valkey/Redis or Caffeine Fallback"]
    end

    subgraph Storage["Persistence & Adapters"]
        PG[("PostgreSQL 17/18\n41 Tables · Flyway V1–V6 · GIN")]
        Files["FileStorageAdapter\n(local / S3-B2-R2 / disabled)"]
        Mail["EmailDeliveryService\n(Resend / Mailpit / none)"]
    end

    UI --> Static
    UI -- "REST + HttpOnly Cookie + SSE" --> Proxy
    Proxy --> Sec --> API
    UI -- "Direct TLS STOMP WS" --> RT
    API --> PG
    API --> Cache
    API --> Files
    API --> Outbox --> Mail
    API --> RT
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the complete module breakdown and networking details.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend Core & Routing** | React 19, JavaScript (`.js`/`.jsx`), React Router v7, Vite 7 |
| **UI, Styling & Animation** | Tailwind CSS v4 (`@tailwindcss/vite`), Radix UI (`avatar`, `dialog`, `dropdown-menu`, `slot`, `switch`, `tabs`, `tooltip`), `class-variance-authority`, `clsx`, `tailwind-merge`, Framer Motion, Lucide React, Recharts |
| **Forms, State & Realtime** | TanStack Query v5, React Hook Form (`@hookform/resolvers`), Zod v4, `@stomp/stompjs`, EventSource (SSE) |
| **Backend Framework & Security** | Java 25 LTS (Eclipse Temurin, Virtual Threads), Spring Boot 4.2 (`webmvc`, `validation`, `actuator`, `restclient`, `cache`), Spring Security, OAuth2 Resource Server (HS256 JWT), BouncyCastle (`Argon2id` + BCrypt upgrade) |
| **Database, Migrations & Search** | PostgreSQL 17/18 (`pg_trgm` trigram & FTS GIN), Spring Data JPA / Hibernate (`ddl-auto=validate`), Flyway (`V1`–`V6`) |
| **Caching, Storage & Mail** | Optional Valkey / Redis (`spring-boot-starter-data-redis`) with Caffeine fallback; AWS SDK for Java S3 (`url-connection-client` for Backblaze B2 / Cloudflare R2) or local disk adapter; Spring Mail SMTP (Mailpit / SMTP relay) or Resend HTTP API with recovery-code fallback |
| **Testing, Linting & Coverage** | JUnit 5, Mockito, Spring Boot Test, Testcontainers (`postgres:18-alpine`, `valkey:8-alpine`), JaCoCo, Vitest, Testing Library, Playwright Chromium E2E, ESLint 9, Prettier |
| **Containers, CI/CD & Hosting** | Docker / Docker Compose (`postgres:18-alpine`, `valkey:8-alpine`, `axllent/mailpit`), GitHub Actions, Vercel Hobby (frontend), Render Free Docker Web Service (backend) |

---

## Quick Start

All local features run at **\$0 cost** with no paid cloud accounts or API keys required.

### Prerequisites
- **Java 25 LTS** (Eclipse Temurin JDK 25)
- **Node.js 20+ LTS** (CI uses Node 24)
- **PostgreSQL 17/18** (via Docker Compose or a local PostgreSQL installation on port `5432`)

### Option 1 — Windows (PowerShell)

```powershell
# 1. Copy example environment variables
Copy-Item .env.example .env

# 2. Launch PostgreSQL (Docker or local portable PG), Spring Boot (dev profile), and Vite dev server
.\scripts\dev-up.ps1
```

### Option 2 — macOS / Linux

```bash
# 1. Copy example environment variables
cp .env.example .env

# 2. Start PostgreSQL (and optional Valkey/Mailpit) + backend + frontend
chmod +x scripts/dev-up.sh
./scripts/dev-up.sh
```

### Option 3 — Manual Startup

```bash
# Terminal 1: Start database (if using Docker)
docker compose up -d

# Terminal 2: Start Spring Boot backend (dev profile)
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# Terminal 3: Start React frontend
cd frontend
npm ci
npm run dev
```

Local URLs:
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:8080/api/v1`

See [.env.example](.env.example) for every supported configuration variable.

---

## Demo Access & Showcase-Data Disclosure

### Local Development Accounts (`dev` profile only)

When running locally with `SPRING_PROFILES_ACTIVE=dev`, the Sign-In page exposes 1-click quick-fill buttons for five seeded roles (`password: SynergiaDev2026!`):

- **Builder Lead (Maya)**: `maya@synergia.local`
- **Builder UI/A11y (Arjun)**: `arjun@synergia.local`
- **Org Publisher (Kerala Relief)**: `civic@synergia.local`
- **Moderator (Rohan)**: `mod@synergia.local`
- **Platform Admin (Kavita)**: `admin@synergia.local`

`ConfigurationValidator` fails startup if `synergia.seed.enabled=true` is ever enabled outside the `dev` profile.

### Production Showcase Catalog Disclosure

To ensure first-time visitors on an empty production deployment can explore realistic civic challenges and solution case studies, SYNERGIA supports an optional showcase catalog (`SYNERGIA_SHOWCASE_SEED_ENABLED=true`):

- **Database Provenance (`V6`)**: Seeded showcase organizations, challenges, teams, workspaces, solutions, and contribution records are explicitly flagged `is_showcase = true` in PostgreSQL.
- **Unmistakable UI Labeling**: Showcase records carry explicit `Sample Organization`, `Showcase Brief`, `Showcase Workspace`, and `Illustrative Solution` indicators plus explanatory banners.
- **Verification Protection**: Showcase solutions cannot be promoted to verified real-world outcomes (`SHOWCASE_IMMUTABLE`), showcase teams carry no public invite codes (`invite_code = NULL`), and showcase accounts use non-loginable CSPRNG hashes under `.invalid` addresses.
- **Real User Content**: Any organization, challenge, workspace, or graduated solution created by real users appears with `showcase = false` and no showcase badges.

---

## Testing & Verification

### Backend (Unit + PostgreSQL Integration Tests + JaCoCo)

```bash
cd backend
./mvnw clean verify
```

> Integration tests (`*IT`) automatically use Testcontainers (`postgres:18-alpine`) when Docker is available, or connect to a local PostgreSQL database (`synergia_test`, configurable via `TEST_DB_URL` / `TEST_DB_USER` / `TEST_DB_PASSWORD`) when Docker is unavailable.

### Frontend (Lint, Format, Unit/Component, Audit, Build, E2E)

```bash
cd frontend
npm ci
npm run lint
npm run format:check
npm test
npm audit --omit=dev --audit-level=high
npm run build
npx playwright test   # Requires running backend on 127.0.0.1:8080 (dev profile)
```

GitHub Actions CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs all backend unit + Testcontainers integration tests, frontend lint/format/unit/audit/build checks, and full Playwright Chromium E2E journeys against PostgreSQL on every push and pull request to `main`.

---

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md) — System topology, modular monolith boundaries, realtime/networking, Flyway `V1`–`V6`
- [Security & Privacy Model](docs/SECURITY_AND_PRIVACY.md) — Auth, BOLA controls, blind evaluation, upload validation, CSP/headers, assurance scope
- [Implementation Report](docs/IMPLEMENTATION_REPORT.md) — Delivered capabilities, verification results, performance benchmarks, known boundaries
- [90-Second Product Walkthrough & Recording Guide](docs/WALKTHROUGH_GUIDE.md) — End-to-end demo script and recording checklist
- [Zero-Cost & Free-Tier Inventory](docs/COST_INVENTORY.md) — Local and cloud free-tier service matrix
- [Database Backup & Restore Guide](docs/DATABASE_BACKUP_RESTORE.md) — PostgreSQL `pg_dump` / `pg_restore` runbooks
- [Project Presentation Deck](frontend/public/SYNERGIA_Project_Presentation.pptx) — 7-slide animated `.pptx` deck (also previewable live on `/presentation`)

---

## Project Status & Roadmap

### Current Status
- All core workflows (Challenge Publishing, Matching, Applicant Triage, Atomic Team/Workspace Provisioning, Real-Time Kanban/Milestones/Discussions/ADRs, Validated Attachments, Versioned Submissions, Bidirectional Blind Evaluation, Impact Registry, Moderation/Appeals, and Platform Governance) are implemented and verified end-to-end.
- **Known Boundaries**:
  - Monetary awards/stipends are informational off-platform metadata only; SYNERGIA does not process or escrow payments.
  - Render Free instances sleep after 15 minutes of inactivity and use ephemeral local storage (persistent cloud attachments require `SYNERGIA_STORAGE_MODE=r2` configured with an S3-compatible bucket such as Backblaze B2 or Cloudflare R2).
  - No third-party penetration test or formal compliance certification has been performed.

### Planned Roadmap
- Presigned direct browser uploads and malware scan pipeline for S3-compatible object storage (Backblaze B2 / Cloudflare R2).
- Automated Lighthouse / axe-core WCAG 2.2 AA CI regression gate across all primary routes.
- Multi-evaluator consensus summary charts and exportable evaluation rubric PDFs.
- Optional OAuth2 / OIDC SSO sign-in for university and civic organization tenants.

---

## Contributing

1. Fork the repository and create a feature branch from `main`.
2. Preserve the established JavaScript (`.js`/`.jsx`) frontend and Spring Boot modular monolith backend conventions.
3. Run `./mvnw clean verify` in `backend/` and `npm run lint && npm run format:check && npm test && npm run build` in `frontend/` before opening a pull request.
4. Add regression tests for any security, authorization, or workflow changes.

## Licensing

This repository does not currently include a `LICENSE` file. Licensing terms remain an owner decision; until a license is explicitly added by the repository owner, all rights are reserved.
