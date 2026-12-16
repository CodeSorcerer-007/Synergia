# SYNERGIA 90-Second Product Walkthrough & Recording Guide

> **Note**: This document provides a practical narration script and recording checklist for demonstrating SYNERGIA live. No pre-recorded video file is bundled in the repository.

## End-to-End Storyline

`Problem → Challenge → Builder Application → Team Formation → Private Workspace → Deliverable Submission → Rubric Evaluation → Public Impact Registry`

---

## 90-Second Narration Script

### 0:00–0:15 — Problem & Platform Overview (`/`)
- **On screen**: Open the SYNERGIA landing page in light mode, hover over the 4-stage interactive lifecycle preview, then toggle dark mode once to show theme parity.
- **Narration**: "Civic institutions, universities, and nonprofits have real operational problems, while skilled builders want meaningful, real-world projects. SYNERGIA turns unstructured problem briefs into structured, accountable delivery—from first brief to verified public case study."

### 0:15–0:30 — Challenge Discovery & Showcase Transparency (`/challenges`, `/challenges/:slug`)
- **On screen**: Open `/challenges`, filter by keyword or category, point out the `Showcase` indicator on illustrative catalog items, and open a challenge detail page showing the 100%-weighted evaluation rubric and off-platform grant note.
- **Narration**: "Builders discover constrained challenges with explicit deliverables and transparent 100%-weighted scoring rubrics. Seeded demonstration entries are unmistakably labeled as showcase records so visitors never confuse sample data with real-world outcomes."

### 0:30–0:45 — Organization Console & Applicant Triage (`/org/:slug`, `/org/:slug/challenges/:id/applications`)
- **On screen**: Sign in as an organization manager, open the Organization Console showing the application funnel chart, then open the Application Review queue to shortlist, ask a clarification question, and accept a builder into a team.
- **Narration**: "Sponsoring organizations publish challenges, manage team roles, and triage applicants without spreadsheet chaos. Accepting an applicant atomically provisions a private team and collaborative workspace."

### 0:45–1:05 — Private Team Workspace (`/workspaces/:id`)
- **On screen**: Switch to the accepted builder's Workspace view. Show `Overview` (live STOMP indicator + progress strip), `Plan & Tasks` (milestones + Kanban board with status mover), `Decisions` (ADR log), and `Files` (magic-byte validated PDF upload).
- **Narration**: "Inside the isolated workspace, non-members are blocked at the service and WebSocket layers. Teams break work into milestones, track tasks on a live list or Kanban board, log Architecture Decision Records, and upload validated deliverables."

### 1:05–1:20 — Deliverable Submission & Blind Rubric Evaluation (`?tab=deliverables`, `?tab=evaluation`)
- **On screen**: Submit Version 1 in `Deliverables`, switch to the assigned evaluator's `Evaluation` tab (highlighting blind identity masking when enabled), score each rubric criterion with live weighted score preview, and finalize as the organization manager.
- **Narration**: "Teams publish versioned deliverables. Assigned evaluators—who cannot mutate team tasks or self-score their own team—grade each criterion objectively, with optional bidirectional blind review."

### 1:20–1:30 — Impact Graduation & Public Registry (`?tab=impact`, `/solutions`)
- **On screen**: Graduate the accepted submission into a public solution with baseline-to-result metrics, confirm it as the publisher, and view the live entry in `/solutions` alongside the Provenance & Verification Legend.
- **Narration**: "Approved deliverables graduate to the Public Impact Registry with clear verification tiers, honest baseline metrics, and permanent contributor credit."

---

## Recording Checklist

1. **Environment**: Run the local `dev` stack (`./scripts/dev-up.ps1` on Windows or `docker compose up` + `./mvnw spring-boot:run` + `npm run dev` on macOS/Linux) so the full interactive dev accounts and local file uploads work cleanly with zero cold-start latency.
2. **Resolution & Scaling**: Record at `1920×1080` (`16:9`) or `1440×900` at 100% browser zoom, with browser bookmarks bar hidden and clean incognito/dedicated profiles for multi-role switching (Organization Manager, Builder, Evaluator).
3. **Audio & Pacing**: Keep pauses brief (~0.5s) on tab switches; zoom in briefly (or hover steadily) when showing the 100% rubric total, Kanban board, and verification tier badges.
4. **Mobile Cutaway (optional 10s)**: Show DevTools responsive mode at `390×844` on `/challenges` and the mobile navigation drawer to demonstrate mobile-first usability.
