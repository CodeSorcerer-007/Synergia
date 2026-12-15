import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FolderGit2,
  Layers,
  Lock,
  Scale,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { Button } from '@/components/ui/button';
import {
  Badge,
  Card,
  CardContent,
  ProgressBar,
  SectionHeader,
  VerificationBadge,
} from '@/components/ui/primitives';
import { CardGridSkeleton, ErrorState } from '@/components/feedback/Feedback';
import { cn } from '@/lib/utils';

const WORKFLOW_STAGES = [
  {
    id: 'brief',
    step: '01',
    label: 'Brief & Rubric',
    title: 'Problem brief locked to a 100% weighted rubric',
    description:
      'Every organization defines concrete technical constraints, acceptance criteria, and scored rubric criteria summing strictly to 100% before accepting applications.',
    meta: [
      { key: 'Rubric weight rule', value: 'Strict 100% invariant' },
      { key: 'Evaluation mode', value: 'Configurable blind review' },
      { key: 'Awards', value: 'Off-platform metadata only' },
    ],
    sampleRows: [
      { label: 'Problem Fit & Field Validity', weight: 40 },
      { label: 'Technical Reliability & Security', weight: 35 },
      { label: 'Documentation & Reproducibility', weight: 25 },
    ],
  },
  {
    id: 'team',
    step: '02',
    label: 'Team Assembly',
    title: 'Transparent skill matching & structured application triage',
    description:
      'Builders apply with skills, role fit, and availability. Organizations shortlist applicants, request clarification, and convert acceptances into active workspaces.',
    meta: [
      { key: 'Matching engine', value: 'Deterministic explainable rules' },
      { key: 'Clarification', value: 'In-thread applicant Q&A' },
      { key: 'Opt-out', value: 'Honored per builder privacy' },
    ],
    sampleRows: [
      { label: 'Shortlisted -> Clarification -> Accepted', weight: 100 },
      { label: 'Team Workspace Provisioned Atomically', weight: 100 },
    ],
  },
  {
    id: 'workspace',
    step: '03',
    label: 'Workspace',
    title: 'Scoped collaboration for milestones, ADRs, and deliverables',
    description:
      'Only accepted team members, organization challenge managers, and assigned evaluators can access a workspace. Tasks, research notes, decisions, files, and v1/v2 packages stay together.',
    meta: [
      { key: 'Access isolation', value: 'Backend BOLA guard enforced' },
      { key: 'Live updates', value: 'STOMP over ticketed WebSocket' },
      { key: 'Upload validation', value: 'Magic-byte & UTF-8 verified' },
    ],
    sampleRows: [
      { label: 'Milestones, List & Drag-and-Drop Kanban', weight: 100 },
      { label: 'Immutable Architecture Decision Records (ADRs)', weight: 100 },
    ],
  },
  {
    id: 'impact',
    step: '04',
    label: 'Verified Impact',
    title: 'Evaluated submissions graduate into public case studies',
    description:
      'Accepted solutions publish outcomes with explicit verification provenance distinguishing platform-verified, publisher-confirmed, evidence-attached, and self-reported metrics.',
    meta: [
      { key: 'Score visibility', value: 'Criterion-level weighted audit' },
      { key: 'Revision loops', value: 'Versioned v1 -> v2 submissions' },
      { key: 'Attribution', value: 'Disputable team contributor ledger' },
    ],
    sampleRows: [
      { label: 'Platform Verified & Publisher Confirmed', weight: 100 },
      { label: 'Public Impact Registry & Case Study', weight: 100 },
    ],
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [activeStageId, setActiveStageId] = useState('brief');

  const challengesQuery = useQuery({
    queryKey: ['landing', 'challenges'],
    queryFn: () => api.get('/challenges?size=6&sort=popularity'),
  });

  const solutionsQuery = useQuery({
    queryKey: ['landing', 'solutions'],
    queryFn: () => api.get('/solutions?size=3'),
  });

  const challenges = challengesQuery.data?.content || [];
  const solutions = solutionsQuery.data?.content || [];
  const activeStage = WORKFLOW_STAGES.find((s) => s.id === activeStageId) || WORKFLOW_STAGES[0];

  return (
    <div className="divide-y divide-[var(--border-hairline)]">
      {/* 1. Hero — Asymmetric Architecture + Interactive Execution Ledger */}
      <section className="relative overflow-hidden bg-[var(--bg-canvas)]">
        <div
          className="pointer-events-none absolute inset-0 bg-archival-grid opacity-55"
          aria-hidden="true"
        />
        <div className="synergia-container relative py-14 sm:py-20 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] shadow-[var(--shadow-xs)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                <span>Problem-to-Solution Collaboration Infrastructure</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.025em] leading-[1.12] text-[var(--text-primary)]">
                Where challenges meet builders and become verifiable impact.
              </h1>

              <p className="max-w-xl text-base sm:text-[17px] leading-relaxed text-[var(--text-secondary)]">
                Organizations publish real-world engineering, civic, climate, and healthcare briefs.
                Capable builders assemble into teams, execute inside private workspaces, and
                graduate rubric-evaluated deliverables into a public impact registry.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild size="lg">
                  <Link to="/challenges">
                    Explore Challenges
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to={isAuthenticated ? '/organizations/new' : '/for-organizations'}>
                    Publish a Challenge
                  </Link>
                </Button>
                <Link
                  to="/solutions"
                  className="inline-flex items-center gap-1 px-1.5 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                >
                  <span>View Impact Registry</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <dl className="grid grid-cols-3 gap-4 border-t border-[var(--border-hairline)] pt-5 text-xs">
                <div>
                  <dt className="text-[var(--text-muted)]">Rubric enforcement</dt>
                  <dd className="mt-1 font-mono font-medium text-[var(--text-primary)]">
                    100% weight sum
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--text-muted)]">Matching model</dt>
                  <dd className="mt-1 font-mono font-medium text-[var(--text-primary)]">
                    Deterministic
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--text-muted)]">Intermediation</dt>
                  <dd className="mt-1 font-mono font-medium text-[var(--text-primary)]">
                    Zero escrow
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6">
              <Card variant="elevated" className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5">
                  <span className="font-mono text-[11px] font-medium text-[var(--text-muted)]">
                    SYNERGIA LIFECYCLE ARCHITECTURE PREVIEW
                  </span>
                  <Badge variant="outline">4 Stages</Badge>
                </div>

                <div
                  role="tablist"
                  aria-label="Challenge to impact lifecycle preview stages"
                  className="grid grid-cols-2 sm:grid-cols-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                  onKeyDown={(e) => {
                    const idx = WORKFLOW_STAGES.findIndex((s) => s.id === activeStage.id);
                    let nextIdx = -1;
                    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % WORKFLOW_STAGES.length;
                    else if (e.key === 'ArrowLeft')
                      nextIdx = (idx - 1 + WORKFLOW_STAGES.length) % WORKFLOW_STAGES.length;
                    else if (e.key === 'Home') nextIdx = 0;
                    else if (e.key === 'End') nextIdx = WORKFLOW_STAGES.length - 1;
                    if (nextIdx >= 0) {
                      e.preventDefault();
                      const nextStage = WORKFLOW_STAGES[nextIdx];
                      setActiveStageId(nextStage.id);
                      document.getElementById(`workflow-tab-${nextStage.id}`)?.focus();
                    }
                  }}
                >
                  {WORKFLOW_STAGES.map((stage) => {
                    const selected = stage.id === activeStage.id;
                    return (
                      <button
                        key={stage.id}
                        id={`workflow-tab-${stage.id}`}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-controls={`workflow-panel-${stage.id}`}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => setActiveStageId(stage.id)}
                        className={cn(
                          'flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer',
                          selected
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50 text-[var(--text-primary)]'
                            : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]/60 hover:text-[var(--text-primary)]'
                        )}
                      >
                        <span className="font-mono text-[10px] text-[var(--accent)]">
                          {stage.step}
                        </span>
                        <span className="truncate">{stage.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div
                  id={`workflow-panel-${activeStage.id}`}
                  role="tabpanel"
                  aria-labelledby={`workflow-tab-${activeStage.id}`}
                  className="p-5 space-y-4"
                >
                  <div className="space-y-1.5">
                    <h2 className="text-base font-semibold text-[var(--text-primary)]">
                      {activeStage.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {activeStage.description}
                    </p>
                  </div>

                  <div className="space-y-2.5 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3.5">
                    {activeStage.sampleRows.map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[var(--text-primary)]">
                            {row.label}
                          </span>
                          <span className="font-mono text-[var(--text-muted)] tnum">
                            {row.weight}%
                          </span>
                        </div>
                        <ProgressBar value={row.weight} label={row.label} />
                      </div>
                    ))}
                  </div>

                  <dl className="grid gap-3 sm:grid-cols-3 border-t border-[var(--border-hairline)] pt-3.5 text-xs">
                    {activeStage.meta.map((item) => (
                      <div key={item.key}>
                        <dt className="text-[var(--text-muted)]">{item.key}</dt>
                        <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                          {item.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Platform Credibility & Core Value Proposition */}
      <section className="bg-[var(--bg-surface)] py-14 sm:py-16">
        <div className="synergia-container">
          <div className="grid gap-8 md:grid-cols-3 md:divide-x md:divide-[var(--border-hairline)]">
            <div className="space-y-2 md:pr-6">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
                Not a job board
              </p>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Structured around concrete operational constraints
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Organizations specify hard technical boundaries, deliverables, eligibility rules,
                and scored evaluation weights before a single application arrives.
              </p>
            </div>
            <div className="space-y-2 md:px-6">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
                Not a generic hackathon list
              </p>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Execution happens in scoped team workspaces
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Accepted applicants receive dedicated workspaces with milestones, Kanban tasks,
                ADRs, research notes, file uploads, and versioned release history.
              </p>
            </div>
            <div className="space-y-2 md:pl-6">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
                Not unverified self-promotion
              </p>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Graduated solutions carry explicit proof levels
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Published metrics display whether claims are platform verified, publisher confirmed,
                backed by attached evidence URLs, or clearly marked sample demonstrations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How SYNERGIA Works */}
      <section className="py-16 sm:py-20">
        <div className="synergia-container space-y-10">
          <SectionHeader
            eyebrow="Workflow"
            title="Four accountable stages from brief to public outcome"
            description="Every action follows strict state transitions, role-based boundaries, and permanent audit trails."
            actions={
              <Button asChild variant="outline" size="sm">
                <Link to="/how-it-works">
                  Read methodology
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            }
          />

          <div className="grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-hairline)] bg-[var(--border-hairline)] md:grid-cols-4">
            {[
              {
                num: '01',
                title: 'Publish Brief & Rubric',
                body: 'Verified or reviewed organizations create detailed problem briefs with required skills and 100%-weighted evaluation criteria.',
              },
              {
                num: '02',
                title: 'Triage & Assemble Teams',
                body: 'Builders review deterministic match explanations and apply. Organizations shortlist, request clarifications, and launch teams.',
              },
              {
                num: '03',
                title: 'Build in Private Workspaces',
                body: 'Teams track milestones, Kanban cards, Architecture Decision Records, research sources, and versioned deliverables.',
              },
              {
                num: '04',
                title: 'Evaluate & Graduate Impact',
                body: 'Assigned evaluators score against each criterion. Accepted packages publish to the registry with confirmed metrics.',
              },
            ].map((item) => (
              <div key={item.num} className="bg-[var(--bg-surface)] p-6 space-y-2.5">
                <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                  {item.num}
                </span>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Challenge Discovery Preview (Real API Data) */}
      <section className="bg-[var(--bg-surface)] py-16 sm:py-20">
        <div className="synergia-container space-y-8">
          <SectionHeader
            eyebrow="Challenge Directory"
            title="Open challenges seeking execution teams"
            description="Live briefs queried directly from the SYNERGIA backend across civic technology, climate engineering, public health, and education."
            actions={
              <Button asChild variant="outline" size="sm">
                <Link to="/challenges">
                  Browse all challenges
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            }
          />

          {challengesQuery.isLoading ? (
            <CardGridSkeleton count={6} />
          ) : challengesQuery.isError ? (
            <ErrorState
              message="Could not fetch challenges right now."
              onRetry={() => challengesQuery.refetch()}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {challenges.map((ch) => (
                <ChallengeCard key={ch.id} challenge={ch} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5 & 6. Builder Experience & Organization Experience */}
      <section className="py-16 sm:py-20">
        <div className="synergia-container grid gap-6 lg:grid-cols-2">
          <Card className="p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>For Builders</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                Turn applied engineering into a verifiable portfolio of shipped outcomes
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Maintain an honest skills and availability profile, understand why a challenge
                matches your background, track clarification prompts, and accumulate confirmed
                contribution records you can dispute or verify anytime.
              </p>
              <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[var(--success)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Deterministic skill and hours-per-week matching with opt-out control</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[var(--success)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Full application status history from shortlist to workspace handoff</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[var(--success)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>8 one-time recovery codes + instant personal data JSON export</span>
                </li>
              </ul>
            </div>
            <div>
              <Button asChild variant="outline">
                <Link to="/register">Create builder account</Link>
              </Button>
            </div>
          </Card>

          <Card className="p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
                <Layers className="h-4 w-4" aria-hidden="true" />
                <span>For Organizations</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                Publish rigorous briefs and oversee evaluation without spreadsheet chaos
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Configure organization roles (`OWNER`, `ADMIN`, `CHALLENGE_MANAGER`, `MEMBER`),
                publish weighted rubrics, compare applicants, assign domain evaluators, and confirm
                verified solutions publicly.
              </p>
              <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[var(--success)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Atomic application acceptance creates team and private workspace together
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[var(--success)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Optional blind evaluation hides team identity during peer scoring</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[var(--success)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Off-platform grant metadata clearly disclosed without holding funds</span>
                </li>
              </ul>
            </div>
            <div>
              <Button asChild variant="outline">
                <Link to="/for-organizations">Explore organization console</Link>
              </Button>
            </div>
          </Card>
        </div>
      </section>

      {/* 7 & 8. Workspace Execution & Evaluation Rigor */}
      <section className="bg-[var(--bg-surface)] py-16 sm:py-20">
        <div className="synergia-container grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Workspace &amp; Assessment
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              Every decision, deliverable, and rubric score stays linked
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Instead of scattering work across chat threads and disconnected spreadsheets, each
              team collaborates in a unified workbench connecting planning, engineering logs, and
              review.
            </p>
            <div className="pt-2 space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <FolderGit2
                  className="h-4 w-4 mt-1 text-[var(--accent)] shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium text-[var(--text-primary)]">
                    Versioned Deliverable Releases
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Submit v1 packages with repository links, live demos, and uploaded proof
                    artifacts; respond to explicit revision requests cleanly in v2+.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ClipboardCheck
                  className="h-4 w-4 mt-1 text-[var(--accent)] shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium text-[var(--text-primary)]">
                    Weighted Criterion Scoring
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Evaluators score every rubric criterion individually so weighted averages and
                    revision feedback remain transparent.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  title: 'Milestones & Task Board',
                  detail:
                    'Switch smoothly between structured list view and status Kanban with full task history and assignee tracking.',
                },
                {
                  title: 'Architecture Decision Records',
                  detail:
                    'Record context, chosen engineering tradeoffs, and status across every technical choice.',
                },
                {
                  title: 'Verified File Attachments',
                  detail:
                    'Magic-byte inspected PDF, image, Markdown, CSV, JSON, and ZIP uploads with BOLA-guarded downloads.',
                },
                {
                  title: 'Blind Review Isolation',
                  detail:
                    'When enabled, evaluators inspect deliverable quality independently before organization finalization.',
                },
              ].map((panel) => (
                <Card key={panel.title} variant="subtle" className="p-5 space-y-1.5">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {panel.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {panel.detail}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. Public Impact Registry Preview */}
      <section className="py-16 sm:py-20">
        <div className="synergia-container space-y-8">
          <SectionHeader
            eyebrow="Public Impact Registry"
            title="Completed solutions with explicit verification provenance"
            description="Sample demonstrations and verified team case studies showing measured baselines, validation methods, and verification status."
            actions={
              <Button asChild variant="outline" size="sm">
                <Link to="/solutions">
                  Explore impact registry
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            }
          />

          {solutionsQuery.isLoading ? (
            <CardGridSkeleton count={3} columns="sm:grid-cols-3" />
          ) : solutionsQuery.isError ? (
            <ErrorState
              message="Could not load published solutions right now."
              onRetry={() => solutionsQuery.refetch()}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {solutions.map((sol) => (
                <Card
                  key={sol.id}
                  variant="interactive"
                  className="flex flex-col justify-between p-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <VerificationBadge status={sol.verificationStatus} />
                      {sol.sampleDemo ? <Badge variant="outline">Sample Demo</Badge> : null}
                    </div>
                    <h3 className="text-base font-semibold leading-snug text-[var(--text-primary)]">
                      <Link to={`/solutions/${sol.slug}`} className="hover:text-[var(--accent)]">
                        {sol.title}
                      </Link>
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {sol.teamName}
                      {sol.organizationName ? ` · ${sol.organizationName}` : ''}
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                      {sol.outcomeSummary}
                    </p>
                    {sol.impactMetrics?.length ? (
                      <div className="rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-2.5 text-xs space-y-1">
                        {sol.impactMetrics.slice(0, 2).map((m) => (
                          <div key={m.id} className="flex items-center justify-between gap-2">
                            <span className="truncate text-[var(--text-secondary)]">
                              {m.metricName}
                            </span>
                            <span className="font-mono font-semibold text-[var(--text-primary)] tnum">
                              {m.metricValue} {m.unit}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs">
                    <span className="text-[var(--text-muted)]">{sol.categoryName}</span>
                    <Link
                      to={`/solutions/${sol.slug}`}
                      className="font-medium text-[var(--accent)] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Case study</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 10. Trust, Security & Transparency */}
      <section className="bg-[var(--bg-surface)] py-16">
        <div className="synergia-container space-y-8">
          <SectionHeader
            eyebrow="Trust & Security"
            title="Designed for honest records and multi-tenant isolation"
            actions={
              <Button asChild variant="outline" size="sm">
                <Link to="/trust-and-safety">Read full security overview</Link>
              </Button>
            }
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                Icon: Lock,
                title: 'Tenant & Workspace Isolation',
                body: 'Server-side authorization guards validate organization roles and workspace memberships across REST, SSE, WebSockets, and file downloads.',
              },
              {
                Icon: ShieldCheck,
                title: 'Rotating Token Defense',
                body: 'Short-lived in-memory access JWTs paired with HttpOnly rotating refresh cookies, replay detection, Argon2id hashing, and recovery codes.',
              },
              {
                Icon: FileCheck2,
                title: 'Verifiable Impact Labels',
                body: 'Platform verified, publisher confirmed, evidence attached, and sample demonstration labels prevent overstated claims.',
              },
              {
                Icon: Scale,
                title: 'Confidential Safety Review',
                body: 'Any participant can submit a confidential moderation report. Appeals and moderator resolutions are logged in immutable audit trails.',
              },
            ].map((item) => {
              const Icon = item.Icon;
              return (
                <Card key={item.title} className="p-5 space-y-2">
                  <Icon className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.body}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. Final Conversion */}
      <section className="py-16 sm:py-20">
        <div className="synergia-container">
          <Card variant="elevated" className="p-8 sm:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl space-y-2">
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  Ready to move a real problem through structured execution?
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  Join as an independent builder to contribute to active briefs, or set up an
                  organization console to publish challenges and verify deliverables.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Button asChild size="lg">
                  <Link to="/challenges">
                    <Award className="h-4 w-4" aria-hidden="true" />
                    Explore Open Challenges
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to={isAuthenticated ? '/organizations/new' : '/register'}>
                    {isAuthenticated ? 'Create Organization' : 'Register Free'}
                  </Link>
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
