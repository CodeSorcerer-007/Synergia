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
    label: 'Clear Brief',
    title: 'Every challenge starts with clear rules and honest goals',
    description:
      'An organization shares what needs solving, practical limits, what finished work looks like, and exactly how answers will be scored before anyone applies.',
    meta: [
      { key: 'Scoring rules', value: 'Published upfront' },
      { key: 'Fairness', value: 'Optional blind review' },
      { key: 'Grants & stipends', value: 'Handed off directly' },
    ],
    sampleRows: [
      { label: 'Solves the real-world problem', weight: 40 },
      { label: 'Reliable & safe to use', weight: 35 },
      { label: 'Easy for staff to run', weight: 25 },
    ],
  },
  {
    id: 'team',
    step: '02',
    label: 'Team Match',
    title: 'Find helpful people and agree on a clear plan together',
    description:
      'People apply with their background and weekly hours. Project leads can ask quick follow-up questions, pick a team, and open their shared workspace in one click.',
    meta: [
      { key: 'Recommendations', value: 'Plain skill & hour fit' },
      { key: 'Follow-up Q&A', value: 'Right inside your inbox' },
      { key: 'Privacy choice', value: 'Hide matching anytime' },
    ],
    sampleRows: [
      { label: 'Applied -> Question Answered -> Accepted', weight: 100 },
      { label: 'Private Workspace Opens Automatically', weight: 100 },
    ],
  },
  {
    id: 'workspace',
    step: '03',
    label: 'Workspace',
    title: 'One quiet room for tasks, files, notes, and team chat',
    description:
      'Only your accepted team, organizers, and reviewers can enter. Check off tasks, upload drafts, record why big choices were made, and see progress clearly.',
    meta: [
      { key: 'Access', value: 'Private to your team' },
      { key: 'Updates', value: 'Instant live sync' },
      { key: 'Files', value: 'Safe document sharing' },
    ],
    sampleRows: [
      { label: 'Milestones, Checklist & Task Board', weight: 100 },
      { label: 'Shared Notes, Research & File Library', weight: 100 },
    ],
  },
  {
    id: 'impact',
    step: '04',
    label: 'Verified Impact',
    title: 'Finished solutions go public with real, honest proof',
    description:
      'Reviewers score your team’s final package against every goal listed upfront. Accepted work is published as a real-world story showing how it was tested.',
    meta: [
      { key: 'Scorecard', value: 'Clear feedback per goal' },
      { key: 'Revisions', value: 'Update & resubmit cleanly' },
      { key: 'Team credit', value: 'Every member credited' },
    ],
    sampleRows: [
      { label: 'Confirmed by the Project Owner', weight: 100 },
      { label: 'Published Public Case Study', weight: 100 },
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
                <span>Simple, step-by-step civic &amp; community collaboration</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.025em] leading-[1.12] text-[var(--text-primary)]">
                Where challenges meet builders and turn into real solutions.
              </h1>

              <p className="max-w-xl text-base sm:text-[17px] leading-relaxed text-[var(--text-secondary)]">
                Organizations describe a real problem that needs help. Builders team up inside a
                shared workspace, get clear feedback, and share finished solutions anyone can trust.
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
                    Post a Problem
                  </Link>
                </Button>
                <Link
                  to="/how-it-works"
                  className="inline-flex items-center gap-1 px-1.5 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                >
                  <span>How it works</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <dl className="grid grid-cols-3 gap-4 border-t border-[var(--border-hairline)] pt-5 text-xs">
                <div>
                  <dt className="text-[var(--text-muted)]">Scoring rules</dt>
                  <dd className="mt-1 font-medium text-[var(--text-primary)]">
                    Clear &amp; upfront
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--text-muted)]">Team matching</dt>
                  <dd className="mt-1 font-medium text-[var(--text-primary)]">Plain reasons</dd>
                </div>
                <div>
                  <dt className="text-[var(--text-muted)]">Platform fees</dt>
                  <dd className="mt-1 font-medium text-[var(--text-primary)]">Zero cost to use</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6">
              <Card variant="elevated" className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    How a project moves forward
                  </span>
                  <Badge variant="outline">4 Simple Steps</Badge>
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
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Clear goals before anyone applies
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Organizations explain real constraints, expected deliverables, and how solutions
                will be judged — so nobody guesses what good work looks like.
              </p>
            </div>
            <div className="space-y-2 md:px-6">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Everything your team needs in one place
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Accepted applicants get a calm, private workspace for checklists, task boards,
                shared files, discussions, and versioned handoffs.
              </p>
            </div>
            <div className="space-y-2 md:pl-6">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Real results with honest labels
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Every completed project clearly shows whether outcomes were checked by the project
                owner, backed by proof files, or tested in the field.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How SYNERGIA Works */}
      <section className="py-16 sm:py-20">
        <div className="synergia-container space-y-10">
          <SectionHeader
            eyebrow="Step by Step"
            title="Four clear steps from problem to finished solution"
            description="Whether you are technical or completely new to project tools, every step shows you clearly what comes next."
            actions={
              <Button asChild variant="outline" size="sm">
                <Link to="/how-it-works">
                  Read step-by-step guide
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            }
          />

          <div className="grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-hairline)] bg-[var(--border-hairline)] md:grid-cols-4">
            {[
              {
                num: '01',
                title: 'Post a Clear Problem',
                body: 'Organizations share what isn’t working, what skills can help, and a simple checklist of what reviewers will look for.',
              },
              {
                num: '02',
                title: 'Review & Pick a Team',
                body: 'Interested builders apply in minutes. Organizers can ask quick questions and turn accepted applicants into an active team.',
              },
              {
                num: '03',
                title: 'Build Together in Private',
                body: 'Your team tracks tasks, shares files, chats, and saves key decisions in a clean, organized workspace.',
              },
              {
                num: '04',
                title: 'Score Fairly & Share Results',
                body: 'Reviewers grade each goal transparently. Approved solutions become a public case study honoring every contributor.',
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
                <span>For Builders &amp; Contributors</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                Use your skills on meaningful work — and keep permanent credit
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Share the hours you have available, see why a project fits you in plain English,
                chat with organizations directly, and build a verified record of what you helped
                ship.
              </p>
              <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[var(--success)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Clear explanations for why each project matches your skills</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[var(--success)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Live status updates from application to active team workspace</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[var(--success)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Download your account data or update privacy controls anytime</span>
                </li>
              </ul>
            </div>
            <div>
              <Button asChild variant="outline">
                <Link to="/register">Join as a builder</Link>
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
                Turn an overwhelming problem into guided team delivery
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Invite colleagues to help manage projects, publish clear problem briefs with scoring
                checklists, review applicants side by side, and confirm finished work publicly.
              </p>
              <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[var(--success)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Accepting an applicant opens their team workspace automatically</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[var(--success)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Optional blind review keeps scoring fair and focused on quality</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[var(--success)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Share stipends or grants directly with zero platform fees</span>
                </li>
              </ul>
            </div>
            <div>
              <Button asChild variant="outline">
                <Link to="/for-organizations">See how organizations use it</Link>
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
              Workspaces &amp; Reviews
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              No scattered emails or lost spreadsheets
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Everything from the first task checklist to the final review score stays connected
              inside one calm team workspace.
            </p>
            <div className="pt-2 space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <FolderGit2
                  className="h-4 w-4 mt-1 text-[var(--accent)] shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium text-[var(--text-primary)]">
                    Easy Versioned Submissions
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Share your first finished draft, read clear feedback if anything needs fixing,
                    and submit an updated version cleanly.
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
                    Transparent Goal-by-Goal Scoring
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Reviewers grade each goal listed in the brief so teams always understand how the
                    final score was calculated.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  title: 'Checklists & Visual Task Board',
                  detail:
                    'View work as a simple list or drag cards across To Do, In Progress, Review, and Done.',
                },
                {
                  title: 'Shared Decision Log',
                  detail:
                    'Write down key team choices and why they were made so everyone stays on the same page.',
                },
                {
                  title: 'Safe File Sharing',
                  detail:
                    'Upload PDFs, images, spreadsheets, and notes into one library visible only to your team.',
                },
                {
                  title: 'Fair Blind Reviews',
                  detail:
                    'When turned on, reviewers focus strictly on the submitted work without seeing team names.',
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
            eyebrow="Completed Work"
            title="Real outcomes with transparent proof"
            description="Completed team projects showing measured results, how they were checked, and who built them."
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
            eyebrow="Trust &amp; Privacy"
            title="Built to protect your team, your privacy, and your credit"
            actions={
              <Button asChild variant="outline" size="sm">
                <Link to="/trust-and-safety">Read trust &amp; safety policy</Link>
              </Button>
            }
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                Icon: Lock,
                title: 'Private Team Spaces',
                body: 'Workspaces, files, and discussions are locked strictly to your team, project organizers, and reviewers.',
              },
              {
                Icon: ShieldCheck,
                title: 'Safe, Simple Sign-In',
                body: 'Modern password protection plus 8 backup codes you can save at signup so you never get locked out.',
              },
              {
                Icon: FileCheck2,
                title: 'Clear Verification Badges',
                body: 'Every published solution shows whether the project owner confirmed the results or proof files are attached.',
              },
              {
                Icon: Scale,
                title: 'Confidential Safety Reports',
                body: 'Flag anything concerning privately — moderators review every report without sharing who raised it.',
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
