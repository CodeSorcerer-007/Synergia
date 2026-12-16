import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize2,
  Minimize2,
  Presentation,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

const TEAM_MEMBERS = [
  { num: '01', name: 'Viswanathan Ashok', accent: 'bg-blue-600' },
  { num: '02', name: 'Jason Samuel', accent: 'bg-emerald-600' },
];

const SLIDE_META = [
  { id: 'title', num: 1, shortLabel: '1. Title & Members' },
  { id: 'abstract', num: 2, shortLabel: '2. Abstract' },
  { id: 'existing', num: 3, shortLabel: '3. Existing System' },
  { id: 'proposed', num: 4, shortLabel: '4. Proposed System' },
  { id: 'screenshots', num: 5, shortLabel: '5. Screenshots' },
  { id: 'coding', num: 6, shortLabel: '6. Sample Coding' },
  { id: 'conclusion', num: 7, shortLabel: '7. Conclusion' },
];

const BACKEND_SNIPPET = `public WorkspaceAccessContext requireReadAccess(
        UUID workspaceId, SynergiaUserPrincipal actor) {
  Workspace ws = workspaceRepository.findById(workspaceId)
      .orElseThrow(() -> new ResourceNotFoundException(
          "Workspace not found."));
  Challenge ch = challengeRepository
      .findWithCategoryById(ws.getChallengeId()).orElseThrow();

  boolean isOrgMgr = isChallengeManager(ch, actor.userId());
  boolean isTeam   = isActiveTeamMember(ws, actor.userId());
  boolean isEval   = isAssignedEvaluator(ch, ws, actor);

  if (!isTeam && !isOrgMgr && !isEval) {
    throw new ForbiddenActionException(
        "Private team workspace access denied.");
  }
  return new WorkspaceAccessContext(ws, ch, role,
      isOrgMgr, isEval, canWrite, canSubmit);
}`;

const FRONTEND_SNIPPET = `// 1. Live weighted rubric preview (EvaluationTab.jsx)
const liveWeightedScore = criteria.reduce((acc, c) => {
  const entry = scores[c.id]?.score ?? c.maxScore;
  const clamped = Math.min(c.maxScore, Math.max(0, entry));
  const ratio = c.maxScore > 0 ? clamped / c.maxScore : 0;
  return acc + ratio * c.weightPercent;
}, 0);

// 2. Safe external URL sanitizer (lib/utils.js)
export function safeExternalHref(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl).trim());
    if (parsed.protocol === 'https:' ||
        parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch { /* reject malformed or javascript: URLs */ }
  return null;
}`;

function SlideHeader({ title, subtitle, pageNum, dark = false }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="space-y-1">
        <h2
          className={cn(
            'text-xl font-bold tracking-tight sm:text-2xl lg:text-[26px]',
            dark ? 'text-white' : 'text-slate-900'
          )}
        >
          {title}
        </h2>
        <p className={cn('text-xs sm:text-sm', dark ? 'text-slate-300' : 'text-slate-600')}>
          {subtitle}
        </p>
      </div>
      <span
        className={cn(
          'shrink-0 rounded-full border px-3 py-1 font-mono text-xs font-semibold',
          dark
            ? 'border-slate-700 bg-slate-800/90 text-slate-200'
            : 'border-slate-200 bg-slate-50 text-slate-600'
        )}
      >
        {pageNum} / 7
      </span>
    </div>
  );
}

function renderSlideContent(index) {
  switch (index) {
    case 0:
      return (
        <div className="flex h-full flex-col justify-between gap-6 bg-slate-950 p-6 text-slate-100 sm:p-8 lg:p-10">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-5 lg:col-span-7">
              <div className="inline-flex items-center rounded-full border border-slate-700 bg-slate-900 px-3.5 py-1 text-[11px] font-semibold tracking-wider text-blue-300">
                PROJECT PRESENTATION · FULL-STACK PLATFORM
              </div>
              <div className="space-y-3">
                <p className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                  SYNERGIA
                </p>
                <p className="text-lg font-semibold leading-snug text-slate-100 sm:text-xl">
                  Where Real-World Challenges Meet Builders and Turn Into Verified Solutions
                </p>
                <p className="max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                  A collaborative innovation platform connecting problem publishers with builders
                  inside isolated real-time workspaces, objective rubric evaluations, and a
                  transparent public Impact Registry.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-300">
                  LIVE DEPLOYMENT &amp; CORE STACK
                </p>
                <p className="text-xs leading-relaxed text-slate-200 sm:text-[13px]">
                  Live URL: https://synergia-zeta.vercel.app
                </p>
                <p className="font-mono text-[11px] text-slate-300 sm:text-xs">
                  React 19 · Vite · Tailwind CSS | Java 25 · Spring Boot 4.2 · PostgreSQL
                </p>
              </div>
            </div>

            <div className="space-y-3 lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-300">
                PRESENTED BY — TEAM MEMBERS
              </p>
              <div className="space-y-3">
                {TEAM_MEMBERS.map((member) => (
                  <div
                    key={member.name}
                    className="flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-900 p-5"
                  >
                    <span
                      className={cn(
                        'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-mono text-base font-bold text-white',
                        member.accent
                      )}
                    >
                      {member.num}
                    </span>
                    <span className="text-lg font-bold tracking-tight text-white sm:text-xl">
                      {member.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
            <span>SYNERGIA Project Deck</span>
            <span className="font-mono">1 / 7</span>
          </div>
        </div>
      );

    case 1:
      return (
        <div className="flex h-full flex-col justify-between gap-5 bg-white p-6 text-slate-900 sm:p-8 lg:p-10">
          <SlideHeader
            title="Abstract"
            subtitle="Overview of the problem domain and platform objective"
            pageNum={2}
          />
          <div className="grid flex-1 gap-4 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-8">
              <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-2">
                <h3 className="text-sm font-bold text-blue-700 sm:text-base">
                  Core Idea &amp; Problem Statement
                </h3>
                <p className="text-xs leading-relaxed text-slate-800 sm:text-sm">
                  Civic agencies, nonprofits, universities, and local communities regularly face
                  practical operational problems, while skilled developers and students want
                  meaningful real-world projects. Today, problem publishing, applicant screening,
                  collaboration, and outcome proof happen across disconnected forms, emails, and
                  chat groups.
                </p>
              </div>
              <div className="flex-1 rounded-xl border border-blue-200 bg-blue-50 p-5 space-y-2">
                <h3 className="text-sm font-bold text-blue-700 sm:text-base">
                  What SYNERGIA Delivers
                </h3>
                <p className="text-xs leading-relaxed text-slate-800 sm:text-sm">
                  SYNERGIA unifies the complete innovation lifecycle inside one secure web platform:
                  structured problem briefs with 100%-weighted scoring rubrics, deterministic skill
                  matching, applicant triage with atomic team and workspace provisioning, live STOMP
                  Kanban boards, bidirectional blind evaluation, and a public Impact Registry with
                  database-backed showcase provenance.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 lg:col-span-4">
              {[
                {
                  metric: '35',
                  label: 'Normalized Tables',
                  desc: 'PostgreSQL 17/18 schema with Flyway V1–V6 migrations & pg_trgm/FTS GIN indexes',
                  box: 'border-slate-200 bg-blue-50/80',
                  accent: 'text-blue-700',
                },
                {
                  metric: '100%',
                  label: 'Weighted Scoring',
                  desc: 'Every evaluation rubric enforces an exact 100% total before teams begin',
                  box: 'border-slate-200 bg-emerald-50/80',
                  accent: 'text-emerald-700',
                },
                {
                  metric: '4 Tiers',
                  label: 'Honest Provenance',
                  desc: 'Platform Verified, Publisher Confirmed, Evidence Attached, Self Reported + Showcase tags',
                  box: 'border-slate-200 bg-slate-50',
                  accent: 'text-slate-900',
                },
              ].map((stat) => (
                <div key={stat.label} className={cn('flex-1 rounded-xl border p-4', stat.box)}>
                  <div className="flex items-baseline gap-2.5">
                    <span className={cn('font-mono text-2xl font-bold', stat.accent)}>
                      {stat.metric}
                    </span>
                    <span className="text-xs font-bold text-slate-900 sm:text-sm">
                      {stat.label}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 sm:text-xs">
                    {stat.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case 2:
      return (
        <div className="flex h-full flex-col justify-between gap-5 bg-white p-6 text-slate-900 sm:p-8 lg:p-10">
          <SlideHeader
            title="Existing System"
            subtitle="Why current ad-hoc tools, spreadsheets, and generic portals break down"
            pageNum={3}
          />
          <div className="grid flex-1 gap-4 sm:grid-cols-2">
            {[
              {
                heading: '01  Fragmented Forms & Emails',
                body: 'Organizations collect applications across PDFs, email threads, and spreadsheets. Follow-up clarifications get buried and team selection drags out for weeks.',
                box: 'bg-red-50/80 border-red-200/80',
                titleCls: 'text-red-700',
              },
              {
                heading: '02  Unclear Rules & Subjective Judging',
                body: 'Hackathons and open portals rarely publish weighted criteria upfront. Builders invest effort in mismatched deliverables without knowing how work is evaluated.',
                box: 'bg-amber-50/80 border-amber-200/80',
                titleCls: 'text-amber-700',
              },
              {
                heading: '03  No Private Workspace Isolation',
                body: 'General chat tools mix outsiders, reviewers, and contributors together—making confidential files, role boundaries, and fair blind reviews impossible.',
                box: 'bg-red-50/80 border-red-200/80',
                titleCls: 'text-red-700',
              },
              {
                heading: '04  Unverified Claims & High Friction',
                body: 'Finished prototypes end up as unverified repository links with no baseline proof, and demonstration examples are easily confused with real-world deployments.',
                box: 'bg-amber-50/80 border-amber-200/80',
                titleCls: 'text-amber-700',
              },
            ].map((card) => (
              <div key={card.heading} className={cn('rounded-xl border p-4 sm:p-5', card.box)}>
                <h3 className={cn('text-sm font-bold sm:text-base', card.titleCls)}>
                  {card.heading}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-800 sm:text-sm">
                  {card.body}
                </p>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-xs font-semibold leading-relaxed text-slate-800 sm:text-sm">
            Core Limitation: Existing workflows force teams to stitch together 5–6 disconnected
            tools, leaving non-technical organizers overwhelmed, workspace data exposed, and
            published outcomes unverified.
          </div>
        </div>
      );

    case 3:
      return (
        <div className="flex h-full flex-col justify-between gap-4 bg-white p-6 text-slate-900 sm:p-8 lg:p-10">
          <SlideHeader
            title="Proposed System"
            subtitle="An integrated, role-safe platform backed by a modular monolith architecture"
            pageNum={4}
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: 'STEP 01',
                title: 'Brief & Rubric',
                desc: 'Publish constraints, deliverables, and a 100%-weighted evaluation rubric upfront.',
                box: 'bg-blue-50 border-blue-200/80',
                accent: 'text-blue-700',
              },
              {
                step: 'STEP 02',
                title: 'Match & Triage',
                desc: 'Deterministic skill matching, clarification Q&A, and 1-click atomic workspace setup.',
                box: 'bg-emerald-50 border-emerald-200/80',
                accent: 'text-emerald-700',
              },
              {
                step: 'STEP 03',
                title: 'Team Workspace',
                desc: 'Private Kanban & List tasks, milestones, ADRs, validated files, and live STOMP sync.',
                box: 'bg-blue-50 border-blue-200/80',
                accent: 'text-blue-700',
              },
              {
                step: 'STEP 04',
                title: 'Review & Impact',
                desc: 'Bidirectional blind rubric scoring, v1/v2 revisions, and verified public case studies.',
                box: 'bg-emerald-50 border-emerald-200/80',
                accent: 'text-emerald-700',
              },
            ].map((s) => (
              <div key={s.step} className={cn('rounded-xl border p-4 space-y-1.5', s.box)}>
                <p className={cn('font-mono text-[11px] font-bold', s.accent)}>{s.step}</p>
                <h3 className="text-sm font-bold text-slate-900">{s.title}</h3>
                <p className="text-xs leading-relaxed text-slate-600">{s.desc}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              SYSTEM ARCHITECTURE &amp; ENGINEERING ADVANTAGES
            </p>
            <div className="grid gap-3 lg:grid-cols-3">
              {[
                {
                  title: 'Frontend UI (React 19)',
                  box: 'bg-slate-50 border-slate-200',
                  accent: 'text-slate-900',
                  bullets: [
                    'WCAG 2.2 AA Light & Dark themes with mobile-first 360px+ responsive layouts.',
                    'Live STOMP WebSocket + SSE updates with cross-tab session sync (navigator.locks).',
                    'Clear Showcase badges distinguishing seeded examples from real outcomes.',
                  ],
                },
                {
                  title: 'Backend API (Java 25 · Spring Boot 4.2)',
                  box: 'bg-blue-50/90 border-blue-200/80',
                  accent: 'text-blue-700',
                  bullets: [
                    'Service-layer BOLA enforcement via WorkspaceAccessGuard & bidirectional blind review.',
                    'Argon2id hashing, Origin-guarded rotating HttpOnly cookies, 8 recovery codes.',
                    'Magic-byte + MIME cross-validated uploads with after-commit storage hygiene.',
                  ],
                },
                {
                  title: 'Database (PostgreSQL 17/18)',
                  box: 'bg-emerald-50/90 border-emerald-200/80',
                  accent: 'text-emerald-700',
                  bullets: [
                    'Flyway V1–V6 schema with explicit is_showcase provenance & 14 new perf indexes.',
                    'Indexed pg_trgm trigram + GIN full-text search (9–14 ms median locally).',
                    'Immutable audit logs & FOR UPDATE SKIP LOCKED transactional outbox.',
                  ],
                },
              ].map((p) => (
                <div key={p.title} className={cn('rounded-xl border p-4 space-y-2', p.box)}>
                  <h4 className={cn('text-xs font-bold sm:text-sm', p.accent)}>{p.title}</h4>
                  <ul className="space-y-1.5 text-[11px] leading-relaxed text-slate-700">
                    {p.bullets.map((b) => (
                      <li key={b} className="flex gap-1.5">
                        <span aria-hidden="true">•</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case 4:
      return (
        <div className="flex h-full flex-col justify-between gap-3 bg-white p-5 text-slate-900 sm:p-7 lg:p-8">
          <SlideHeader
            title="Screenshot of the Project"
            subtitle="Genuine application screens captured from the running SYNERGIA platform"
            pageNum={5}
          />
          <div className="grid flex-1 gap-4 lg:grid-cols-12 lg:items-center">
            <div className="flex flex-col gap-2.5 lg:col-span-7">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                <img
                  src="/slides/03-challenges-directory.png"
                  alt="SYNERGIA Challenge Directory screenshot showing plain-English filters and Showcase Brief badges"
                  className="aspect-[16/10] max-h-[350px] w-full rounded-lg object-cover object-top"
                />
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5">
                <p className="text-xs font-bold text-blue-700 sm:text-sm">
                  Challenge Directory — Civic, Health, Education &amp; Hardware Briefs
                </p>
                <p className="mt-0.5 text-[11px] text-slate-700 sm:text-xs">
                  Plain-English filters, Showcase Brief provenance indicators, off-platform grant
                  tags, and skill-matched briefs.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 space-y-1">
                <img
                  src="/slides/01-landing-light.png"
                  alt="SYNERGIA Landing Hero screenshot"
                  className="aspect-[16/9] max-h-[190px] w-full rounded-lg object-cover object-top"
                />
                <p className="text-center text-[11px] font-semibold text-slate-600">
                  Landing Hero — Interactive 4-step workflow
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 space-y-1">
                <img
                  src="/slides/07-workspace-kanban.png"
                  alt="SYNERGIA Team Workspace Kanban screenshot"
                  className="aspect-[16/9] max-h-[190px] w-full rounded-lg object-cover object-top"
                />
                <p className="text-center text-[11px] font-semibold text-slate-600">
                  Team Workspace — Live STOMP Kanban &amp; Milestones
                </p>
              </div>
            </div>
          </div>
        </div>
      );

    case 5:
      return (
        <div className="flex h-full flex-col justify-between gap-4 bg-white p-6 text-slate-900 sm:p-8 lg:p-10">
          <SlideHeader
            title="Sample Coding"
            subtitle="Server-side workspace access guard and real-time weighted rubric calculation"
            pageNum={6}
          />
          <div className="grid flex-1 gap-4 lg:grid-cols-2">
            <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="rounded-t-lg bg-slate-800 px-3.5 py-2 font-mono text-[11px] font-bold text-blue-300">
                BACKEND (JAVA 25) · WorkspaceAccessGuard.java
              </div>
              <pre className="flex-1 overflow-x-auto rounded-b-lg bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-slate-100">
                <code>{BACKEND_SNIPPET}</code>
              </pre>
              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-600">
                Purpose: Enforces private workspace isolation and evaluator read-only boundaries
                inside the service layer so outsiders never access team data.
              </p>
            </div>

            <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="rounded-t-lg bg-slate-800 px-3.5 py-2 font-mono text-[11px] font-bold text-emerald-300">
                FRONTEND (REACT 19) · EvaluationTab.jsx &amp; utils.js
              </div>
              <pre className="flex-1 overflow-x-auto rounded-b-lg bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-slate-100">
                <code>{FRONTEND_SNIPPET}</code>
              </pre>
              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-600">
                Purpose: Computes 100%-weighted rubric scores live while sanitizing external
                deliverable links against unsafe schemes.
              </p>
            </div>
          </div>
        </div>
      );

    case 6:
    default:
      return (
        <div className="flex h-full flex-col justify-between gap-5 bg-slate-950 p-6 text-slate-100 sm:p-8 lg:p-10">
          <SlideHeader
            title="Conclusion & Future Scope"
            subtitle="Summary of verified engineering outcomes and roadmap opportunities"
            pageNum={7}
            dark
          />
          <div className="grid flex-1 gap-4 lg:grid-cols-12">
            <div className="grid gap-3 lg:col-span-7">
              {[
                {
                  title: 'End-to-End Delivery Platform',
                  desc: 'Unifies challenge publishing, skill matching, applicant triage, real-time workspaces, rubric grading, and public Impact Registry attribution.',
                },
                {
                  title: 'Accessible & Credible by Design',
                  desc: 'WCAG 2.2 AA light/dark themes, 360px+ responsive layouts, keyboard-accessible Kanban controls, and explicit Showcase vs. Verified badges.',
                },
                {
                  title: 'Hardened Security & Isolation',
                  desc: 'Service-layer BOLA guards, bidirectional blind evaluation, Argon2id + Origin-checked rotating refresh cookies, and magic-byte file validation.',
                },
                {
                  title: 'Verified End-to-End & Cloud Live',
                  desc: '31 backend unit tests, 9 PostgreSQL integration tests (Flyway V1–V6), Vitest UI & a11y suite, 4 Playwright E2E suites, 0 npm audit issues.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-1"
                >
                  <h3 className="text-xs font-bold text-blue-300 sm:text-sm">{item.title}</h3>
                  <p className="text-[11px] leading-relaxed text-slate-200 sm:text-xs">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-4 lg:col-span-5">
              <div className="flex-1 rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-3">
                <h3 className="text-sm font-bold text-emerald-300 sm:text-base">
                  Future Enhancements
                </h3>
                <ol className="space-y-2 text-xs leading-relaxed text-slate-200 sm:text-[13px]">
                  <li>1. Persistent Cloudflare R2 bucket storage for multi-instance uploads</li>
                  <li>2. Multi-evaluator consensus charts &amp; exportable PDF scorecards</li>
                  <li>3. Optional OAuth2 / OIDC SSO for university &amp; civic organizations</li>
                  <li>4. Automated axe-core WCAG 2.2 AA checks in GitHub Actions CI</li>
                </ol>
              </div>
              <div className="rounded-xl border border-blue-600/80 bg-slate-900/95 p-5 space-y-2">
                <p className="text-xl font-bold text-white">Thank You · Questions?</p>
                <p className="text-xs text-blue-300">Live Site: https://synergia-zeta.vercel.app</p>
                <p className="text-xs font-semibold text-slate-200">
                  Viswanathan Ashok · Jason Samuel
                </p>
              </div>
            </div>
          </div>
        </div>
      );
  }
}

export function PresentationPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const stageRef = useRef(null);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => Math.min(SLIDE_META.length - 1, prev + 1));
  }, []);

  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === stageRef.current);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'Home') {
        event.preventDefault();
        setActiveIndex(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        setActiveIndex(SLIDE_META.length - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev]);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement === stageRef.current) {
        await document.exitFullscreen?.();
      } else {
        await stageRef.current?.requestFullscreen?.();
      }
    } catch {
      // Browser denied fullscreen; keep non-fullscreen stage intact
    }
  };

  return (
    <div className="synergia-container py-6 space-y-4 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="xs" asChild>
              <Link to="/">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to SYNERGIA
              </Link>
            </Button>
            <Badge variant="outline">
              <Presentation className="h-3 w-3" aria-hidden="true" />7 Slides · Project Deck
            </Badge>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            SYNERGIA Project Presentation
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Present fullscreen'}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </span>
          </Button>
          <Button variant="primary" size="sm" asChild>
            <a
              href="/SYNERGIA_Project_Presentation.pptx"
              download="SYNERGIA_Project_Presentation.pptx"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download .pptx
            </a>
          </Button>
        </div>
      </div>

      <nav aria-label="Slide selector" className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {SLIDE_META.map((slide, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(
                'shrink-0 cursor-pointer rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs font-medium transition-colors',
                isCurrent
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
              )}
            >
              {slide.shortLabel}
            </button>
          );
        })}
      </nav>

      <section
        ref={stageRef}
        aria-label={`Presentation slide ${activeIndex + 1} of ${SLIDE_META.length}`}
        className={cn(
          'overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-strong)] shadow-[var(--shadow-md)]',
          isFullscreen
            ? 'flex h-screen w-screen flex-col justify-between bg-slate-950 p-4 gap-3'
            : 'min-h-[420px] lg:aspect-[16/9]'
        )}
      >
        <div
          className={cn(
            'w-full overflow-y-auto',
            isFullscreen ? 'flex-1 rounded-[var(--radius-lg)]' : 'h-full'
          )}
        >
          {renderSlideContent(activeIndex)}
        </div>

        {isFullscreen ? (
          <div className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-slate-800 bg-slate-900/95 px-4 py-2 text-xs text-slate-200">
            <span className="font-mono">
              Slide {activeIndex + 1} / {SLIDE_META.length}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={goPrev}
                disabled={activeIndex === 0}
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={goNext}
                disabled={activeIndex === SLIDE_META.length - 1}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button type="button" variant="outline" size="xs" onClick={toggleFullscreen}>
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                Exit
              </Button>
            </div>
          </div>
        ) : null}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-xs text-[var(--text-muted)]">
          Slide <span className="font-mono font-semibold">{activeIndex + 1}</span> of{' '}
          <span className="font-mono">{SLIDE_META.length}</span> · Use{' '}
          <span className="font-mono">←</span> / <span className="font-mono">→</span> arrow keys
        </p>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={goPrev}
            disabled={activeIndex === 0}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={goNext}
            disabled={activeIndex === SLIDE_META.length - 1}
          >
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
