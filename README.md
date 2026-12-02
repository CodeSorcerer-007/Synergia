# SYNERGIA

**Where challenges meet builders and become measurable solutions.**

SYNERGIA is a full-stack collaborative innovation platform connecting organizations facing concrete engineering, civic, climate, healthcare, and education problems with multidisciplinary builders who form teams, execute in structured workspaces, submit versioned deliverables for rubric evaluation, and graduate verified outcomes into a public impact registry.

---

## Core Architecture & Stack

- **Backend**: Java 25 LTS · Spring Boot 4.2.0 (`spring-boot-starter-webmvc`, Spring Security 7 + Nimbus JWT + Argon2id, Spring Data JPA + Hibernate 7, Flyway 12 migrations, WebSocket STOMP + SSE, Springdoc OpenAPI 3.2.1).
- **Database**: PostgreSQL 17/18 (primary normalized schema across 35 tables with GIN full-text indexes).
- **Frontend**: React 19 (pure JavaScript `.js`/`.jsx`, zero TypeScript) · Vite · Tailwind CSS v4 · Radix UI primitives · TanStack Query · React Hook Form + Zod · Recharts · Lucide React · Framer Motion · `@stomp/stompjs`.
- **Zero-Cost Operation**: Works completely without paid external APIs, paid SaaS dependencies, or payment intermediation.

---

## Quick Start (Local Development)

### 1. Prerequisites
- Java 25 LTS (Eclipse Temurin JDK 25)
- Node.js 20+ LTS & npm
- PostgreSQL 17/18 (via Docker Compose or local PostgreSQL binary)

### 2. One-Command Startup

**Windows (PowerShell):**
```powershell
.\scripts\dev-up.ps1
```

**macOS / Linux:**
```bash
chmod +x scripts/dev-up.sh
./scripts/dev-up.sh
```

Or run manually:
```bash
cp .env.example .env
docker compose up -d
cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
cd frontend && npm install && npm run dev
```

### 3. Local URLs & Dev Seed Accounts
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:8080/api/v1`
- **Swagger / OpenAPI**: `http://localhost:8080/swagger-ui.html`
- **Health Check**: `http://localhost:8080/actuator/health`

Under `-Dspring-boot.run.profiles=dev` (`synergia.seed.enabled=true`), local sample demo accounts are available via `GET /api/v1/system/demo-accounts` and the quick-fill buttons on `/login` (`maya@synergia.local`, `arjun@synergia.local`, `civic@synergia.local`, `mod@synergia.local`, `admin@synergia.local`).

---

## Verification & Testing Commands

### Backend (Unit + PostgreSQL Integration + JaCoCo)
```bash
cd backend
./mvnw verify
```

### Frontend (ESLint + Vitest + Production Build + Playwright E2E)
```bash
cd frontend
npm run lint
npm test
npm run build
npx playwright test
```

---

## Payment & Grant Policy
SYNERGIA does **not** process payments, hold escrow, collect fees, or trigger disbursements. Any grant or reward amounts displayed on challenge cards are informational off-platform metadata managed directly by sponsoring organizations.

---

## Documentation
- [Architecture Overview](docs/ARCHITECTURE.md)
- [Security & Privacy Model](docs/SECURITY_AND_PRIVACY.md)
- [Zero-Cost & Free-Tier Inventory](docs/COST_INVENTORY.md)
- [Database Backup & Restore Guide](docs/DATABASE_BACKUP_RESTORE.md)
- [Implementation Report](docs/IMPLEMENTATION_REPORT.md)
