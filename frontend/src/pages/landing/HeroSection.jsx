import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge, Card, ProgressBar } from '@/components/ui/primitives';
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
      { label: 'Applied → Question Answered → Accepted', status: 'Tracked' },
      { label: 'Private Workspace Opens Automatically', status: 'Automated' },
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
      { label: 'Milestones, Checklist & Task Board', status: 'Live Sync' },
      { label: 'Shared Notes, Research & File Library', status: 'Private' },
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
      { label: 'Confirmed by the Project Owner', status: 'Verified' },
      { label: 'Published Public Case Study', status: 'Public' },
    ],
  },
];

/**
 * Asymmetric hero section with interactive keyboard-accessible lifecycle preview.
 * @param {{ isAuthenticated: boolean }} props
 */
export function HeroSection({ isAuthenticated }) {
  const [activeStageId, setActiveStageId] = useState('brief');
  const activeStage = WORKFLOW_STAGES.find((s) => s.id === activeStageId) || WORKFLOW_STAGES[0];

  return (
    <section className="bg-[var(--bg-canvas)]">
      <div className="synergia-container py-12 sm:py-16 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="min-w-0 lg:col-span-6 space-y-6">
            <p className="text-sm font-medium text-[var(--accent)]">
              Civic and community problem solving
            </p>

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
                  Browse Open Challenges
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
                className="px-1.5 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
              >
                How it works
              </Link>
            </div>

            <dl className="grid grid-cols-3 gap-4 border-t border-[var(--border-hairline)] pt-5 text-xs">
              <div>
                <dt className="text-[var(--text-muted)]">Scoring rules</dt>
                <dd className="mt-1 font-medium text-[var(--text-primary)]">Clear &amp; upfront</dd>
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

          <div className="min-w-0 lg:col-span-6">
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
                  {activeStage.sampleRows.map((row) =>
                    row.weight != null ? (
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
                    ) : (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                      >
                        <span className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)]">
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 text-[var(--success)]"
                            aria-hidden="true"
                          />
                          <span>{row.label}</span>
                        </span>
                        <Badge variant="success">{row.status}</Badge>
                      </div>
                    )
                  )}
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
  );
}
