import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CircleCheckBig,
  Database,
  Download,
  FileCheck2,
  FileWarning,
  FolderKanban,
  LayoutDashboard,
  LayoutGrid,
  LockOpen,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Presentation,
  Rocket,
  RotateCcw,
  Scale,
  Server,
  ShieldCheck,
  StickyNote,
  TriangleAlert,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1];
const MotionDiv = motion.div;

const TEAM_MEMBERS = [
  { num: '01', name: 'Viswanathan Ashok', accent: 'text-[#2F54EB] dark:text-[#93C5FD]' },
  { num: '02', name: 'Jason Samuel', accent: 'text-[#0F766E] dark:text-[#5EEAD4]' },
];

const SLIDE_META = [
  {
    id: 'title',
    num: 1,
    shortLabel: '1. Title & Members',
    title: 'SYNERGIA',
    notes:
      'Welcome judges and attendees. Presenters Viswanathan Ashok and Jason Samuel introduce SYNERGIA, a live collaborative platform running at https://synergia-zeta.vercel.app.',
  },
  {
    id: 'abstract',
    num: 2,
    shortLabel: '2. Abstract',
    title: 'Abstract',
    notes:
      'Highlight the stark gap between ad-hoc coordination tools and SYNERGIA’s unified 41-table lifecycle, 100%-weighted upfront rubrics, and 4 verification tiers.',
  },
  {
    id: 'existing',
    num: 3,
    shortLabel: '3. Existing System',
    title: 'Existing System',
    notes:
      'Walk row by row down the 4 operational breakdowns in existing workflows before introducing SYNERGIA’s architecture on Slide 4.',
  },
  {
    id: 'proposed',
    num: 4,
    shortLabel: '4. Proposed System',
    title: 'Proposed System',
    notes:
      'Explain the 4-stage user journey across top circles and highlight our security and performance stack in React 19, Java 25 Spring Boot 4.2, and PostgreSQL.',
  },
  {
    id: 'screenshots',
    num: 5,
    shortLabel: '5. Screenshots',
    title: 'Screenshot of the Project',
    notes:
      'Point out live directory filters, explicit Showcase Brief provenance pills, landing hero walkthrough, and private STOMP Kanban workspace. Click any screenshot to zoom.',
  },
  {
    id: 'coding',
    num: 6,
    shortLabel: '6. Sample Coding',
    title: 'Sample Coding',
    notes:
      'Walk through server-side access enforcement in WorkspaceAccessGuard.java on the left and real-time rubric math plus URL link protection on the right.',
  },
  {
    id: 'conclusion',
    num: 7,
    shortLabel: '7. Conclusion',
    title: 'Conclusion & Future Scope',
    notes:
      'Recap verified metrics (33 backend unit, 9 PostgreSQL IT, 42 Vitest, 4 Playwright E2E), future direct B2/R2 upload & OIDC SSO roadmap, and invite questions.',
  },
];

const EXISTING_ROWS = [
  {
    num: 'ISSUE 01',
    heading: 'Fragmented Triage',
    Icon: FileWarning,
    iconCls: 'text-[#BE123C]',
    desc: 'Applications scatter across PDFs, email threads, and spreadsheets; follow-up questions bury qualified builders.',
    tag: 'Slow selection',
    tagCls: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]',
  },
  {
    num: 'ISSUE 02',
    heading: 'Opaque Judging Rules',
    Icon: Scale,
    iconCls: 'text-[#B45309]',
    desc: 'Portals rarely lock weighted rubric criteria upfront, leaving builders guessing how deliverables will be scored.',
    tag: 'Biased scoring',
    tagCls: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  },
  {
    num: 'ISSUE 03',
    heading: 'No Workspace Isolation',
    Icon: LockOpen,
    iconCls: 'text-[#BE123C]',
    desc: 'General group chats expose drafts, shared links, and contributor identities across outsiders and evaluators.',
    tag: 'Data exposure',
    tagCls: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]',
  },
  {
    num: 'ISSUE 04',
    heading: 'Unverified Claims',
    Icon: TriangleAlert,
    iconCls: 'text-[#B45309]',
    desc: 'Finished prototypes remain self-reported links where demo seed records cannot be distinguished from real outcomes.',
    tag: 'Low trust',
    tagCls: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  },
];

const PIPELINE_STEPS = [
  {
    num: 'STAGE 01',
    title: 'Brief & Rubric',
    desc: 'Publish constraints, scope, and a locked 100%-weighted scoring rubric.',
    Icon: FileCheck2,
    circleCls: 'bg-[#2F54EB]',
    labelCls: 'text-[#2F54EB]',
  },
  {
    num: 'STAGE 02',
    title: 'Match & Triage',
    desc: 'Deterministic skill matching, clarification Q&A, and atomic workspace creation.',
    Icon: Users,
    circleCls: 'bg-[#0F766E]',
    labelCls: 'text-[#0F766E]',
  },
  {
    num: 'STAGE 03',
    title: 'Team Workspace',
    desc: 'Private Kanban, milestones, decision logs, validated uploads, and STOMP sync.',
    Icon: FolderKanban,
    circleCls: 'bg-[#2F54EB]',
    labelCls: 'text-[#2F54EB]',
  },
  {
    num: 'STAGE 04',
    title: 'Review & Impact',
    desc: 'Bidirectional blind grading, v1/v2 revisions, and public Impact Registry records.',
    Icon: ShieldCheck,
    circleCls: 'bg-[#0F766E]',
    labelCls: 'text-[#0F766E]',
  },
];

const ARCH_PILLARS = [
  {
    title: 'Client UI / React 19',
    Icon: LayoutDashboard,
    accentCls: 'text-[#111318]',
    iconCls: 'text-[#111318]',
    bullets: [
      'WCAG 2.2 AA light and dark palettes with 360px+ responsive views.',
      'Live STOMP + SSE updates synced across tabs via navigator.locks.',
      'Clear Showcase badges separating examples from verified impact.',
    ],
  },
  {
    title: 'API & Security / Java 25',
    Icon: Server,
    accentCls: 'text-[#2F54EB]',
    iconCls: 'text-[#2F54EB]',
    bullets: [
      'Service-layer BOLA enforcement in WorkspaceAccessGuard + blind review.',
      'Argon2id passwords, Origin-checked rotating cookies, 8 recovery codes.',
      'Magic-byte and MIME validated uploads with after-commit cleanup.',
    ],
  },
  {
    title: 'Database / PostgreSQL 17/18',
    Icon: Database,
    accentCls: 'text-[#0F766E]',
    iconCls: 'text-[#0F766E]',
    bullets: [
      '41 normalized tables managed via Flyway V1–V6 with is_showcase flags.',
      'Indexed pg_trgm trigram and GIN full-text search (9–14 ms locally).',
      'Immutable audit trails and SKIP LOCKED transactional outbox.',
    ],
  },
];

function StaggerBlock({ children, delay = 0, reduced = false, className = '' }) {
  if (reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <MotionDiv
      initial={{ opacity: 0, transform: 'translateY(10px)' }}
      animate={{ opacity: 1, transform: 'translateY(0px)' }}
      transition={{ duration: 0.34, delay, ease: EASE }}
      className={className}
    >
      {children}
    </MotionDiv>
  );
}

function SlideHeader({ title, subtitle, pageNum, dark = false, rightSlot = null }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-1">
        <h2
          className={cn(
            'text-2xl font-bold tracking-tight sm:text-[28px]',
            dark ? 'text-slate-50' : 'text-[#111318]'
          )}
        >
          {title}
        </h2>
        <p className={cn('text-xs sm:text-[13px]', dark ? 'text-slate-400' : 'text-[#525A69]')}>
          {subtitle}
        </p>
      </div>
      <div className="flex items-start gap-6">
        {rightSlot}
        <span
          className={cn(
            'shrink-0 font-mono text-[11px] font-semibold tracking-wider',
            dark ? 'text-slate-400' : 'text-[#525A69]'
          )}
        >
          0{pageNum} / 07
        </span>
      </div>
    </div>
  );
}

function renderSlideContent(index, reduced, onZoomImage) {
  switch (index) {
    case 0:
      return (
        <div
          className="relative flex h-full flex-col justify-between overflow-hidden bg-[#0B0D12] p-6 text-slate-100 sm:p-9 lg:p-11"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.06) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        >
          <div className="grid flex-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-6 lg:col-span-7">
              <StaggerBlock reduced={reduced} delay={0.02} className="space-y-4">
                <img
                  src="/brand/synergia-lockup-dark.png"
                  alt="SYNERGIA"
                  className="h-9 w-auto object-contain sm:h-11"
                />
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#93C5FD]">
                  Project Presentation / Full-Stack Innovation Platform
                </p>
              </StaggerBlock>

              <StaggerBlock reduced={reduced} delay={0.08} className="space-y-3">
                <p className="text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-4xl lg:text-[42px]">
                  Where Real-World Challenges Turn Into Verified Solutions
                </p>
                <p className="max-w-xl text-sm leading-relaxed text-slate-300">
                  Connecting organizations and builder teams inside private STOMP workspaces,
                  100%-weighted rubric evaluations, and a transparent public Impact Registry.
                </p>
              </StaggerBlock>

              <StaggerBlock
                reduced={reduced}
                delay={0.14}
                className="space-y-1.5 border-t border-slate-800 pt-4 font-mono text-xs"
              >
                <p className="font-semibold text-[#93C5FD]">
                  LIVE DEPLOYMENT &nbsp;&nbsp; https://synergia-zeta.vercel.app
                </p>
                <p className="text-slate-400">
                  React 19 | Vite | Java 25 | Spring Boot 4.2 | PostgreSQL
                </p>
              </StaggerBlock>
            </div>

            <div className="space-y-4 border-t border-slate-800 pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <StaggerBlock reduced={reduced} delay={0.12}>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#93C5FD]">
                  Presented By
                </p>
              </StaggerBlock>

              <div className="divide-y divide-slate-800 border-y border-slate-800">
                {TEAM_MEMBERS.map((member, mIdx) => (
                  <StaggerBlock
                    key={member.name}
                    reduced={reduced}
                    delay={0.18 + mIdx * 0.08}
                    className="flex items-baseline gap-5 py-6"
                  >
                    <span className={cn('font-mono text-2xl font-bold', member.accent)}>
                      {member.num}
                    </span>
                    <span className="text-2xl font-bold tracking-tight text-white sm:text-[26px]">
                      {member.name}
                    </span>
                  </StaggerBlock>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 font-mono text-[11px] text-slate-400">
            <span>SYNERGIA Project Presentation</span>
            <span>01 / 07</span>
          </div>
        </div>
      );

    case 1:
      return (
        <div className="grid h-full bg-white text-[#111318] lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-9 lg:col-span-7 lg:p-11">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold tracking-tight text-[#111318] sm:text-[28px]">
                Abstract
              </h2>
              <p className="text-xs text-[#525A69] sm:text-[13px]">
                Problem domain and core architectural objective
              </p>
            </div>

            <div className="my-6 space-y-6">
              <StaggerBlock reduced={reduced} delay={0.05} className="space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2F54EB]">
                  01 &nbsp; The Coordination Gap
                </p>
                <p className="text-sm leading-relaxed text-[#111318] sm:text-[15px]">
                  Civic agencies, nonprofits, universities, and research groups publish complex
                  challenges while developers seek real-world engineering work. Today, applications,
                  clarifications, task execution, and proof of delivery fragment across disconnected
                  emails, PDFs, spreadsheets, and ad-hoc chat channels.
                </p>
              </StaggerBlock>

              <div className="h-px bg-[#E5E2DA]" />

              <StaggerBlock reduced={reduced} delay={0.12} className="space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0F766E]">
                  02 &nbsp; What SYNERGIA Delivers
                </p>
                <p className="text-sm leading-relaxed text-[#111318] sm:text-[15px]">
                  SYNERGIA unifies the full challenge-to-solution lifecycle inside one role-isolated
                  platform: structured problem briefs with upfront 100%-weighted rubrics,
                  deterministic skill matching, atomic team provisioning, live STOMP Kanban boards,
                  bidirectional blind evaluation, and a public Impact Registry with database-backed
                  showcase provenance.
                </p>
              </StaggerBlock>
            </div>

            <div />
          </div>

          <div className="flex flex-col justify-between bg-[#0B0D12] p-6 text-slate-100 sm:p-9 lg:col-span-5 lg:p-10">
            <div className="flex justify-end font-mono text-[11px] font-semibold tracking-wider text-slate-400">
              02 / 07
            </div>

            <div className="my-4 divide-y divide-slate-800">
              {[
                {
                  metric: '41',
                  color: 'text-[#93C5FD]',
                  label: 'Normalized PostgreSQL Tables',
                  desc: 'Flyway V1–V6 schema with indexed pg_trgm trigram and GIN full-text search.',
                },
                {
                  metric: '100%',
                  color: 'text-[#5EEAD4]',
                  label: 'Weighted Evaluation Rubrics',
                  desc: 'Exact 100% criterion weight enforcement published upfront before builds start.',
                },
                {
                  metric: '4 Tiers',
                  color: 'text-white',
                  label: 'Honest Verification Provenance',
                  desc: 'Platform Verified, Publisher Confirmed, Evidence Attached, Self Reported, plus Showcase tags.',
                },
              ].map((stat, idx) => (
                <StaggerBlock
                  key={stat.label}
                  reduced={reduced}
                  delay={0.14 + idx * 0.08}
                  className="py-5 first:pt-2 last:pb-2 space-y-1"
                >
                  <p className={cn('text-4xl font-extrabold tracking-tight', stat.color)}>
                    {stat.metric}
                  </p>
                  <p className="text-sm font-bold text-white">{stat.label}</p>
                  <p className="text-xs leading-relaxed text-slate-400">{stat.desc}</p>
                </StaggerBlock>
              ))}
            </div>

            <div />
          </div>
        </div>
      );

    case 2:
      return (
        <div className="flex h-full flex-col justify-between gap-5 bg-[#F8F7F4] p-6 text-[#111318] sm:p-9 lg:p-10">
          <SlideHeader
            title="Existing System"
            subtitle="Structural failures across ad-hoc spreadsheets and group chats"
            pageNum={3}
            rightSlot={
              <div className="hidden sm:flex items-center gap-6">
                <div>
                  <p className="text-lg font-extrabold leading-none text-[#BE123C]">5–6 Tools</p>
                  <p className="mt-1 text-[11px] text-[#525A69]">Stitched per challenge</p>
                </div>
                <div>
                  <p className="text-lg font-extrabold leading-none text-[#B45309]">0%</p>
                  <p className="mt-1 text-[11px] text-[#525A69]">Blind review isolation</p>
                </div>
              </div>
            }
          />

          <div className="flex-1 overflow-hidden rounded-xl border border-[#E5E2DA] bg-white">
            <div className="hidden grid-cols-12 border-b border-[#E5E2DA] px-5 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525A69] sm:grid">
              <span className="col-span-4">Failure Point</span>
              <span className="col-span-6">Observed Breakdown Today</span>
              <span className="col-span-2 text-right">Core Impact</span>
            </div>
            <div className="divide-y divide-[#E5E2DA]">
              {EXISTING_ROWS.map((row, idx) => {
                const Icon = row.Icon;
                return (
                  <StaggerBlock
                    key={row.num}
                    reduced={reduced}
                    delay={0.06 + idx * 0.07}
                    className="grid items-center gap-3 px-5 py-3.5 sm:grid-cols-12"
                  >
                    <div className="flex items-start gap-3 sm:col-span-4">
                      <Icon
                        className={cn('mt-0.5 h-5 w-5 shrink-0', row.iconCls)}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-mono text-[10px] font-semibold text-[#525A69]">
                          {row.num}
                        </p>
                        <h3 className="text-sm font-bold text-[#111318] sm:text-[15px]">
                          {row.heading}
                        </h3>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-[#414856] sm:col-span-6 sm:text-[13px]">
                      {row.desc}
                    </p>
                    <div className="sm:col-span-2 sm:flex sm:justify-end">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                          row.tagCls
                        )}
                      >
                        {row.tag}
                      </span>
                    </div>
                  </StaggerBlock>
                );
              })}
            </div>
          </div>

          <p className="text-xs font-semibold text-[#111318] sm:text-[13px]">
            Limitation Summary: Existing workflows lack role-scoped workspaces, enforced upfront
            rubrics, and verifiable delivery provenance.
          </p>
        </div>
      );

    case 3:
      return (
        <div className="flex h-full flex-col justify-between gap-5 bg-white p-6 text-[#111318] sm:p-9 lg:p-10">
          <SlideHeader
            title="Proposed System"
            subtitle="Connected 4-stage workflow powered by a Spring Boot & PostgreSQL modular monolith"
            pageNum={4}
          />

          <div className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div
              className="pointer-events-none absolute left-9 right-24 top-6 hidden h-0.5 bg-[#CBC6BA] lg:block"
              aria-hidden="true"
            />
            {PIPELINE_STEPS.map((st, idx) => {
              const Icon = st.Icon;
              return (
                <StaggerBlock
                  key={st.num}
                  reduced={reduced}
                  delay={0.05 + idx * 0.07}
                  className="relative space-y-2.5"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        'relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow-sm',
                        st.circleCls
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span
                      className={cn(
                        'bg-white pr-2 pt-0.5 font-mono text-[11px] font-bold tracking-wider',
                        st.labelCls
                      )}
                    >
                      {st.num}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#111318]">{st.title}</h3>
                  <p className="text-xs leading-relaxed text-[#414856]">{st.desc}</p>
                </StaggerBlock>
              );
            })}
          </div>

          <StaggerBlock
            reduced={reduced}
            delay={0.28}
            className="rounded-xl border border-[#E5E2DA] bg-[#F8F7F4] p-5 space-y-3"
          >
            <p className="border-b border-[#E5E2DA] pb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2F54EB]">
              System Architecture Stack
            </p>
            <div className="grid gap-5 md:grid-cols-3 md:divide-x md:divide-[#E5E2DA]">
              {ARCH_PILLARS.map((pillar, idx) => {
                const Icon = pillar.Icon;
                return (
                  <div key={pillar.title} className={cn('space-y-2', idx > 0 && 'md:pl-5')}>
                    <div className="flex items-center gap-2">
                      <Icon className={cn('h-4 w-4 shrink-0', pillar.iconCls)} aria-hidden="true" />
                      <h4 className={cn('text-sm font-bold', pillar.accentCls)}>{pillar.title}</h4>
                    </div>
                    <ul className="space-y-1.5 text-xs leading-relaxed text-[#414856]">
                      {pillar.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </StaggerBlock>
        </div>
      );

    case 4:
      return (
        <div className="flex h-full flex-col justify-between gap-3 bg-[#F8F7F4] p-5 text-[#111318] sm:p-7 lg:p-8">
          <SlideHeader
            title="Screenshot of the Project"
            subtitle="Genuine screens captured from the running SYNERGIA web application"
            pageNum={5}
          />

          <div className="grid flex-1 gap-4 lg:grid-cols-12 lg:items-start">
            <StaggerBlock reduced={reduced} delay={0.05} className="space-y-2 lg:col-span-7">
              <div className="overflow-hidden rounded-xl border border-[#E5E2DA] bg-white shadow-md">
                <div className="flex items-center justify-between bg-[#0B0D12] px-3.5 py-1.5 font-mono text-[11px] text-slate-300">
                  <span>synergia-zeta.vercel.app/challenges</span>
                  <span className="text-[10px] text-slate-400">Click image to zoom</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onZoomImage?.(
                      '/slides/03-challenges-directory.png',
                      'Challenge Directory — Search, Filters & Showcase Provenance'
                    )
                  }
                  className="block w-full cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2F54EB]"
                >
                  <img
                    src="/slides/03-challenges-directory.png"
                    alt="SYNERGIA Challenge Directory screenshot showing plain-English filters and Showcase Brief badges"
                    className="aspect-[16/10] w-full max-h-[340px] object-cover object-top"
                  />
                </button>
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-[#111318]">
                  Challenge Directory / Search, Filters &amp; Showcase Provenance
                </p>
                <p className="text-xs text-[#414856]">
                  Indexed pg_trgm search, plain-English categories, grant flags, and explicit
                  Showcase Brief tags.
                </p>
              </div>
            </StaggerBlock>

            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
              <StaggerBlock reduced={reduced} delay={0.14} className="space-y-1">
                <button
                  type="button"
                  onClick={() =>
                    onZoomImage?.(
                      '/slides/01-landing-light.png',
                      'Landing Hero — 4-Step Workflow Overview'
                    )
                  }
                  className="block w-full cursor-zoom-in overflow-hidden rounded-xl border border-[#E5E2DA] bg-white shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2F54EB]"
                >
                  <img
                    src="/slides/01-landing-light.png"
                    alt="SYNERGIA Landing Hero screenshot"
                    className="aspect-[16/10] w-full max-h-[188px] object-cover object-top"
                  />
                </button>
                <p className="text-xs font-semibold text-[#111318]">
                  Landing Hero / 4-Step Workflow Overview
                </p>
              </StaggerBlock>

              <StaggerBlock reduced={reduced} delay={0.22} className="space-y-1">
                <button
                  type="button"
                  onClick={() =>
                    onZoomImage?.(
                      '/slides/07-workspace-kanban.png',
                      'Team Workspace — Live STOMP Kanban Board'
                    )
                  }
                  className="block w-full cursor-zoom-in overflow-hidden rounded-xl border border-[#E5E2DA] bg-white shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2F54EB]"
                >
                  <img
                    src="/slides/07-workspace-kanban.png"
                    alt="SYNERGIA Team Workspace Kanban screenshot"
                    className="aspect-[16/10] w-full max-h-[188px] object-cover object-top"
                  />
                </button>
                <p className="text-xs font-semibold text-[#111318]">
                  Team Workspace / Live STOMP Kanban Board
                </p>
              </StaggerBlock>
            </div>
          </div>
        </div>
      );

    case 5:
      return (
        <div className="flex h-full flex-col justify-between gap-4 bg-[#F8F7F4] p-6 text-[#111318] sm:p-9 lg:p-10">
          <SlideHeader
            title="Sample Coding"
            subtitle="Service-layer workspace isolation guard and live frontend rubric scoring"
            pageNum={6}
          />

          <div className="grid flex-1 gap-5 lg:grid-cols-2">
            <StaggerBlock reduced={reduced} delay={0.06} className="flex flex-col gap-2.5">
              <div className="flex flex-1 flex-col overflow-hidden rounded-xl bg-[#0B0D12] shadow-md">
                <div className="bg-[#181E2C] px-4 py-2.5 font-mono text-[11px] font-semibold text-[#93C5FD]">
                  BACKEND (JAVA 25) / WorkspaceAccessGuard.java
                </div>
                <pre className="flex-1 overflow-x-auto p-4 font-mono text-[11px] leading-[1.45] text-slate-200">
                  <code>
                    <span className="font-semibold text-[#7DD3FC]">public</span>{' '}
                    <span className="text-[#FCD34D]">WorkspaceAccessContext</span>{' '}
                    <span className="font-semibold text-white">requireReadAccess</span>({'\n    '}
                    <span className="text-[#FCD34D]">UUID</span> workspaceId,{' '}
                    <span className="text-[#FCD34D]">SynergiaUserPrincipal</span> actor) {'{'}
                    {'\n  '}
                    <span className="text-[#FCD34D]">Workspace</span> ws =
                    workspaceRepository.findById(workspaceId)
                    {'\n      '}.orElseThrow(() -&gt;{' '}
                    <span className="font-semibold text-[#7DD3FC]">new</span>{' '}
                    <span className="text-[#FCD34D]">ResourceNotFoundException</span>(
                    {'\n          '}
                    <span className="text-[#6EE7B7]">&quot;Workspace not found.&quot;</span>));
                    {'\n  '}
                    <span className="text-[#FCD34D]">Challenge</span> challenge =
                    challengeRepository
                    {'\n      '}.findWithCategoryById(ws.getChallengeId()).orElseThrow();
                    {'\n  '}
                    <span className="font-semibold text-[#7DD3FC]">var</span> tm =
                    teamMemberRepository.findByTeamIdAndUserIdAndStatus(
                    {'\n      '}ws.getTeamId(), actor.userId(),{' '}
                    <span className="text-[#6EE7B7]">&quot;ACTIVE&quot;</span>);
                    {'\n  '}
                    <span className="font-semibold text-[#7DD3FC]">boolean</span> isMgr =
                    challengeService.canUserManage(challenge, actor);
                    {'\n  '}
                    <span className="font-semibold text-[#7DD3FC]">boolean</span> isEval =
                    evaluatorAssignmentRepository
                    {'\n      '}.findByChallengeIdAndWorkspaceIdAndEvaluatorId(
                    {'\n          '}challenge.getId(), workspaceId, actor.userId()).isPresent();
                    {'\n  '}
                    <span className="font-semibold text-[#7DD3FC]">if</span> (tm.isEmpty()
                    &amp;&amp; !isMgr &amp;&amp; !isEval) {'{'}
                    {'\n    '}
                    <span className="font-semibold text-[#7DD3FC]">throw new</span>{' '}
                    <span className="text-[#FCD34D]">ForbiddenActionException</span>({'\n        '}
                    <span className="text-[#6EE7B7]">
                      &quot;You do not have access to this private workspace.&quot;
                    </span>
                    );
                    {'\n  '}
                    {'}'}
                    {'\n  '}
                    <span className="font-semibold text-[#7DD3FC]">return new</span>{' '}
                    <span className="text-[#FCD34D]">WorkspaceAccessContext</span>(ws, challenge,
                    {'\n      '}effectiveRole, isMgr, isEval, canWriteCollab, canSubmit);
                    {'\n'}
                    {'}'}
                  </code>
                </pre>
              </div>
              <p className="text-xs leading-relaxed text-[#414856]">
                Why it matters: Enforces object-level workspace isolation inside the service
                boundary so uninvited users cannot query team tasks or files.
              </p>
            </StaggerBlock>

            <StaggerBlock reduced={reduced} delay={0.14} className="flex flex-col gap-2.5">
              <div className="flex flex-1 flex-col overflow-hidden rounded-xl bg-[#0B0D12] shadow-md">
                <div className="bg-[#181E2C] px-4 py-2.5 font-mono text-[11px] font-semibold text-[#5EEAD4]">
                  FRONTEND (REACT 19) / EvaluationTab.jsx &amp; utils.js
                </div>
                <pre className="flex-1 overflow-x-auto p-4 font-mono text-[11px] leading-[1.45] text-slate-200">
                  <code>
                    <span className="text-slate-500">
                      {'// 1. Weighted rubric preview (EvaluationTab.jsx)'}
                    </span>
                    {'\n'}
                    <span className="font-semibold text-[#7DD3FC]">const</span> liveWeightedScore =
                    criteria.reduce((acc, c) =&gt; {'{'}
                    {'\n  '}
                    <span className="font-semibold text-[#7DD3FC]">const</span> entry =
                    scores[c.id]?.score ?? c.maxScore;
                    {'\n  '}
                    <span className="font-semibold text-[#7DD3FC]">const</span> ratio = c.maxScore
                    &gt; <span className="text-[#FCD34D]">0</span>
                    {'\n      '}? Math.min(c.maxScore, Math.max(
                    <span className="text-[#FCD34D]">0</span>, Number(entry))) / c.maxScore
                    {'\n      '}: <span className="text-[#FCD34D]">0</span>;{'\n  '}
                    <span className="font-semibold text-[#7DD3FC]">return</span> acc + ratio *
                    c.weightPercent;
                    {'\n'}
                    {'}'}, <span className="text-[#FCD34D]">0</span>);
                    {'\n\n'}
                    <span className="text-slate-500">
                      {'// 2. External link URL sanitizer (lib/utils.js)'}
                    </span>
                    {'\n'}
                    <span className="font-semibold text-[#7DD3FC]">export function</span>{' '}
                    <span className="text-[#FCD34D]">safeExternalHref</span>(rawUrl) {'{'}
                    {'\n  '}
                    <span className="font-semibold text-[#7DD3FC]">if</span> (!rawUrl || typeof
                    rawUrl !== <span className="text-[#6EE7B7]">&apos;string&apos;</span>){' '}
                    <span className="font-semibold text-[#7DD3FC]">return</span>{' '}
                    <span className="text-[#FCD34D]">null</span>;{'\n  '}
                    <span className="font-semibold text-[#7DD3FC]">try</span> {'{'}
                    {'\n    '}
                    <span className="font-semibold text-[#7DD3FC]">const</span> parsed ={' '}
                    <span className="font-semibold text-[#7DD3FC]">new</span>{' '}
                    <span className="text-[#FCD34D]">URL</span>(rawUrl.trim());
                    {'\n    '}
                    <span className="font-semibold text-[#7DD3FC]">if</span> (parsed.protocol ==={' '}
                    <span className="text-[#6EE7B7]">&apos;https:&apos;</span> ||
                    {'\n        '}parsed.protocol ==={' '}
                    <span className="text-[#6EE7B7]">&apos;http:&apos;</span>){' '}
                    <span className="font-semibold text-[#7DD3FC]">return</span> parsed.href;
                    {'\n  '}
                    {'}'} <span className="font-semibold text-[#7DD3FC]">catch</span> {'{'}{' '}
                    <span className="font-semibold text-[#7DD3FC]">return</span>{' '}
                    <span className="text-[#FCD34D]">null</span>; {'}'}
                    {'\n  '}
                    <span className="font-semibold text-[#7DD3FC]">return</span>{' '}
                    <span className="text-[#FCD34D]">null</span>;{'\n'}
                    {'}'}
                  </code>
                </pre>
              </div>
              <p className="text-xs leading-relaxed text-[#414856]">
                Why it matters: Computes live weighted rubric totals transparently while blocking
                unsafe link schemes in team deliverables.
              </p>
            </StaggerBlock>
          </div>
        </div>
      );

    case 6:
    default:
      return (
        <div className="flex h-full flex-col justify-between gap-5 bg-[#0B0D12] p-6 text-slate-100 sm:p-9 lg:p-10">
          <SlideHeader
            title="Conclusion & Future Scope"
            subtitle="Verified delivery outcomes and next architectural milestones"
            pageNum={7}
            dark
          />

          <div className="grid flex-1 gap-6 lg:grid-cols-12">
            <div className="divide-y divide-slate-800 lg:col-span-7">
              {[
                {
                  title: 'Unified Innovation Lifecycle',
                  desc: 'Combines challenge briefs, skill matching, isolated team spaces, rubric reviews, and Impact Registry attribution in one app.',
                },
                {
                  title: 'Accessible & Credible by Design',
                  desc: 'WCAG 2.2 AA light and dark palettes, 360px+ responsive layouts, keyboard Kanban controls, and Showcase provenance flags.',
                },
                {
                  title: 'Hardened Security & Isolation',
                  desc: 'Service-layer BOLA checks, bidirectional blind scoring, Argon2id + Origin-checked HttpOnly cookies, magic-byte file checks.',
                },
                {
                  title: 'Automated Quality Gate Passing',
                  desc: '33 backend unit tests, 9 PostgreSQL ITs (Flyway V1–V6), 42 Vitest tests, 4 Playwright E2E suites, 0 prod npm vulnerabilities.',
                },
              ].map((item, idx) => (
                <StaggerBlock
                  key={item.title}
                  reduced={reduced}
                  delay={0.05 + idx * 0.07}
                  className="flex gap-3.5 py-3.5 first:pt-1 last:pb-1"
                >
                  <CircleCheckBig
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#5EEAD4]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white sm:text-[15px]">{item.title}</h3>
                    <p className="text-xs leading-relaxed text-slate-300">{item.desc}</p>
                  </div>
                </StaggerBlock>
              ))}
            </div>

            <div className="flex flex-col gap-4 lg:col-span-5">
              <StaggerBlock
                reduced={reduced}
                delay={0.24}
                className="flex-1 rounded-xl border border-slate-800 bg-[#131722] p-5 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <Rocket className="h-4 w-4 text-[#93C5FD]" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-[#93C5FD] sm:text-base">
                    Future Enhancements
                  </h3>
                </div>
                <ol className="space-y-2 text-xs leading-relaxed text-slate-200 sm:text-[13px]">
                  <li>01 &nbsp; Presigned direct uploads &amp; file scan pipeline (B2 / R2)</li>
                  <li>02 &nbsp; Multi-evaluator consensus charts &amp; PDF scorecards</li>
                  <li>03 &nbsp; Organization OIDC / OAuth2 SSO onboarding</li>
                  <li>04 &nbsp; Automated axe-core accessibility gates inside CI</li>
                </ol>
              </StaggerBlock>

              <StaggerBlock
                reduced={reduced}
                delay={0.32}
                className="rounded-xl border border-[#2F54EB] bg-[#181E2C] p-5 space-y-2.5"
              >
                <div className="flex items-center gap-3">
                  <img
                    src="/brand/synergia-mark-dark.png"
                    alt="SYNERGIA mark"
                    className="h-8 w-8 object-contain"
                  />
                  <p className="text-xl font-bold text-white">Thank You / Questions?</p>
                </div>
                <div className="space-y-0.5 font-mono text-xs text-[#93C5FD]">
                  <p>https://synergia-zeta.vercel.app</p>
                  <p className="font-sans text-sm font-semibold text-slate-200">
                    Viswanathan Ashok &nbsp;|&nbsp; Jason Samuel
                  </p>
                </div>
              </StaggerBlock>
            </div>
          </div>
        </div>
      );
  }
}

export function PresentationPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPresenting, setIsPresenting] = useState(false);
  const [showOverview, setShowOverview] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [zoomedShot, setZoomedShot] = useState(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const stageRef = useRef(null);
  const hadNativeFullscreenRef = useRef(false);
  const prefersReduced = Boolean(useReducedMotion());

  const selectSlide = useCallback((nextIdx) => {
    setActiveIndex((prev) => {
      const clamped = Math.max(0, Math.min(SLIDE_META.length - 1, nextIdx));
      if (clamped !== prev) {
        setDirection(clamped > prev ? 1 : -1);
      }
      return clamped;
    });
    setShowOverview(false);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev <= 0) return prev;
      setDirection(-1);
      return prev - 1;
    });
  }, []);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev >= SLIDE_META.length - 1) return prev;
      setDirection(1);
      return prev + 1;
    });
  }, []);

  const enterFullscreen = useCallback(async () => {
    setIsPresenting(true);
    setTimerRunning(true);
    stageRef.current?.focus?.({ preventScroll: true });
    try {
      if (document.fullscreenElement !== stageRef.current && stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
      }
    } catch {
      // Browser or iframe denied native fullscreen; fixed theater fallback stays active
    }
  }, []);

  const exitFullscreen = useCallback(async () => {
    setIsPresenting(false);
    setTimerRunning(false);
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.();
      }
    } catch {
      // Ignore native fullscreen exit errors
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (isPresenting || document.fullscreenElement) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }, [enterFullscreen, exitFullscreen, isPresenting]);

  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, []);

  useEffect(() => {
    if (!isPresenting) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    stageRef.current?.focus?.({ preventScroll: true });
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isPresenting]);

  useEffect(() => {
    if (!timerRunning) return undefined;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    const onFullscreenChange = () => {
      const activeNative = document.fullscreenElement === stageRef.current;
      if (activeNative) {
        hadNativeFullscreenRef.current = true;
        setIsPresenting(true);
        setTimerRunning(true);
      } else if (hadNativeFullscreenRef.current) {
        hadNativeFullscreenRef.current = false;
        setIsPresenting(false);
        setTimerRunning(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (zoomedShot) {
        if (event.key === 'Escape') setZoomedShot(null);
        return;
      }
      if (event.key === 'ArrowRight' || event.key === 'PageDown') {
        event.preventDefault();
        goNext();
      } else if (event.key === ' ' && isPresenting && tag !== 'BUTTON' && tag !== 'A') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'Home') {
        event.preventDefault();
        selectSlide(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        selectSlide(SLIDE_META.length - 1);
      } else if (event.key === 'g' || event.key === 'G') {
        event.preventDefault();
        setShowOverview((prev) => !prev);
      } else if (event.key === 'n' || event.key === 'N') {
        event.preventDefault();
        setShowNotes((prev) => !prev);
      } else if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        toggleFullscreen();
      } else if (event.key === 'Escape') {
        if (showOverview) {
          setShowOverview(false);
        } else if (isPresenting) {
          exitFullscreen();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    exitFullscreen,
    goNext,
    goPrev,
    isPresenting,
    selectSlide,
    showOverview,
    toggleFullscreen,
    zoomedShot,
  ]);

  const progressPct = ((activeIndex + 1) / SLIDE_META.length) * 100;
  const activeSlideMeta = SLIDE_META[activeIndex];
  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');

  const zoomModal = zoomedShot ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={zoomedShot.caption}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0B0D12]/90 p-4 backdrop-blur-sm"
      onClick={() => setZoomedShot(null)}
    >
      <div
        className="max-w-5xl space-y-2 rounded-xl border border-slate-700 bg-[#131722] p-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-1 text-xs text-slate-200">
          <span className="font-semibold">{zoomedShot.caption}</span>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="text-slate-300 hover:text-white"
            onClick={() => setZoomedShot(null)}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Close
          </Button>
        </div>
        <img
          src={zoomedShot.src}
          alt={zoomedShot.caption}
          className="max-h-[82vh] w-full rounded-lg object-contain"
        />
      </div>
    </div>
  ) : null;

  return (
    <div className="synergia-container py-4 space-y-3 sm:py-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="xs" asChild>
              <Link to="/">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to SYNERGIA
              </Link>
            </Button>
            <Badge variant="outline">
              <Presentation className="h-3 w-3" aria-hidden="true" />7 Slides · Animated Deck
            </Badge>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            SYNERGIA Project Presentation
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={showOverview ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setShowOverview((p) => !p)}
            aria-pressed={showOverview}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Overview</span>
          </Button>
          <Button
            type="button"
            variant={showNotes ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setShowNotes((p) => !p)}
            aria-pressed={showNotes}
          >
            <StickyNote className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Speaker Notes</span>
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={toggleFullscreen}
            aria-label={isPresenting ? 'Exit fullscreen mode' : 'Present in fullscreen mode'}
            aria-pressed={isPresenting}
          >
            {isPresenting ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isPresenting ? 'Exit Fullscreen' : 'Present Fullscreen'}</span>
          </Button>
          <Button variant="outline" size="sm" asChild>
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
              onClick={() => selectSlide(idx)}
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
        tabIndex={-1}
        aria-label={`Presentation slide ${activeIndex + 1} of ${SLIDE_META.length}`}
        className={cn(
          'relative overflow-hidden outline-none',
          isPresenting
            ? 'fixed inset-0 z-50 flex h-screen w-screen flex-col items-center justify-between gap-2.5 bg-[#0B0D12] p-3 sm:p-5'
            : 'min-h-[440px] rounded-[var(--radius-xl)] border border-[var(--border-strong)] shadow-[var(--shadow-md)] lg:aspect-[16/9]'
        )}
      >
        <div
          className={cn(
            'pointer-events-none inset-x-0 top-0 z-20 h-0.5 bg-transparent',
            isPresenting ? 'fixed' : 'absolute'
          )}
          aria-hidden="true"
        >
          <div
            className="h-full bg-[#2F54EB] transition-[width] duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div
          className={cn(
            'relative overflow-y-auto',
            isPresenting
              ? 'my-auto w-full max-w-[min(97vw,calc((100vh-116px)*16/9))] flex-1 max-h-[calc(100vh-108px)] rounded-[var(--radius-xl)] border border-slate-800 shadow-[0_24px_60px_rgba(0,0,0,0.65)] lg:aspect-[16/9]'
              : 'h-full w-full'
          )}
        >
          <MotionDiv
            key={activeIndex}
            initial={
              prefersReduced ? false : { opacity: 0, transform: `translateX(${direction * 22}px)` }
            }
            animate={prefersReduced ? undefined : { opacity: 1, transform: 'translateX(0px)' }}
            transition={{ duration: 0.28, ease: EASE }}
            className="h-full w-full"
          >
            {renderSlideContent(activeIndex, prefersReduced, (src, caption) =>
              setZoomedShot({ src, caption })
            )}
          </MotionDiv>

          {showOverview ? (
            <div className="absolute inset-0 z-30 overflow-y-auto bg-[#0B0D12]/95 p-6 backdrop-blur-sm">
              <div className="mb-4 flex items-center justify-between text-slate-200">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#93C5FD]">
                  Slide Overview — Click any slide to jump
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="text-slate-300 hover:text-white"
                  onClick={() => setShowOverview(false)}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Close
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {SLIDE_META.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => selectSlide(idx)}
                    className={cn(
                      'cursor-pointer rounded-xl border p-4 text-left transition-colors',
                      idx === activeIndex
                        ? 'border-[#2F54EB] bg-[#181E2C] text-white'
                        : 'border-slate-800 bg-[#131722] text-slate-300 hover:border-slate-600'
                    )}
                  >
                    <p className="font-mono text-[11px] font-bold text-[#93C5FD]">
                      0{slide.num} / 07
                    </p>
                    <p className="mt-1 text-sm font-bold text-white">{slide.title}</p>
                    <p className="mt-1.5 line-clamp-3 text-[11px] text-slate-400">{slide.notes}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {isPresenting ? (
          <div className="w-full max-w-5xl space-y-2">
            {showNotes ? (
              <div
                aria-label="Fullscreen speaker notes"
                className="rounded-xl border border-slate-800 bg-[#131722]/95 px-4 py-2.5 text-xs text-slate-200 backdrop-blur-sm"
              >
                <span className="font-mono font-semibold text-[#93C5FD]">Notes: </span>
                <span>{activeSlideMeta.notes}</span>
              </div>
            ) : null}
            <div
              data-testid="fullscreen-presenter-hud"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#131722]/95 px-4 py-2 text-xs text-slate-200 shadow-lg backdrop-blur-sm"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono font-semibold text-white">
                  0{activeIndex + 1} / 0{SLIDE_META.length}
                </span>
                <span className="hidden text-slate-400 sm:inline">{activeSlideMeta.title}</span>
                <div
                  className="hidden items-center gap-1 md:flex"
                  role="group"
                  aria-label="Jump slide"
                >
                  {SLIDE_META.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectSlide(idx)}
                      aria-label={`Go to slide ${s.num}`}
                      className={cn(
                        'h-2 rounded-full transition-all cursor-pointer',
                        idx === activeIndex
                          ? 'w-5 bg-[#2F54EB]'
                          : 'w-2 bg-slate-700 hover:bg-slate-500'
                      )}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="hidden items-center gap-1 rounded-md border border-slate-800 bg-[#0B0D12] px-2 py-1 font-mono text-[11px] text-slate-300 sm:flex">
                  <span>
                    {mins}:{secs}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    aria-label={timerRunning ? 'Pause timer' : 'Resume timer'}
                    className="cursor-pointer rounded p-0.5 text-slate-400 hover:text-white"
                  >
                    {timerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setElapsedSec(0)}
                    aria-label="Reset timer"
                    className="cursor-pointer rounded p-0.5 text-slate-400 hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowOverview((p) => !p)}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                    showOverview
                      ? 'border-[#2F54EB] bg-[#2F54EB] text-white'
                      : 'border-slate-700 bg-[#181E2C] text-slate-200 hover:border-slate-500'
                  )}
                >
                  <LayoutGrid className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Grid</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowNotes((p) => !p)}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                    showNotes
                      ? 'border-[#2F54EB] bg-[#2F54EB] text-white'
                      : 'border-slate-700 bg-[#181E2C] text-slate-200 hover:border-slate-500'
                  )}
                >
                  <StickyNote className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Notes</span>
                </button>

                <button
                  type="button"
                  onClick={goPrev}
                  disabled={activeIndex === 0}
                  aria-label="Previous slide in fullscreen"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-700 bg-[#181E2C] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Prev</span>
                </button>

                <button
                  type="button"
                  onClick={goNext}
                  disabled={activeIndex === SLIDE_META.length - 1}
                  aria-label="Next slide in fullscreen"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#2F54EB] bg-[#2F54EB] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#2242C7] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={exitFullscreen}
                  aria-label="Exit fullscreen mode"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-700 bg-[#0B0D12] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
                >
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Exit</span>
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {isPresenting ? zoomModal : null}
      </section>

      {showNotes ? (
        <aside
          aria-label="Speaker notes"
          className="rounded-[var(--radius-lg)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-sm text-[var(--text-secondary)]"
        >
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            Speaker Notes · Slide 0{activeIndex + 1}
          </p>
          <p className="mt-1 leading-relaxed">{activeSlideMeta.notes}</p>
        </aside>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-xs text-[var(--text-muted)]">
          Slide <span className="font-mono font-semibold">{activeIndex + 1}</span> of{' '}
          <span className="font-mono">{SLIDE_META.length}</span> · Keys:{' '}
          <span className="font-mono">←/→</span> navigate · <span className="font-mono">F</span>{' '}
          fullscreen · <span className="font-mono">G</span> grid ·{' '}
          <span className="font-mono">N</span> notes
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

      {!isPresenting ? zoomModal : null}
    </div>
  );
}
