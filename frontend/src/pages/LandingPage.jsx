import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { SynergiaLogo } from '@/components/brand/SynergiaLogo';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent } from '@/components/ui/primitives';
import { PageSkeleton } from '@/components/feedback/Feedback';

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: Compass,
    title: 'Define Real Constraints',
    body: 'Organizations publish problems with clear acceptance criteria, weighted evaluation rubrics, and verifiable deliverables.',
  },
  {
    step: '02',
    icon: Users,
    title: 'Form Balanced Teams',
    body: 'Builders apply with concrete capabilities. Transparent skill matching pairs complementary contributors into structured teams.',
  },
  {
    step: '03',
    icon: Layers,
    title: 'Execute in Workspaces',
    body: 'Every accepted team gets a private workspace with milestones, tasks, ADR decision logs, research citations, and evidence files.',
  },
  {
    step: '04',
    icon: ShieldCheck,
    title: 'Verify Outcomes Publicly',
    body: 'Evaluators score versioned submissions against the rubric. Confirmed deliverables graduate into evidence-backed public solutions.',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  const challengesQuery = useQuery({
    queryKey: ['landing', 'challenges'],
    queryFn: () => api.get('/challenges?status=PUBLISHED&size=3&sort=popular'),
  });

  const solutionsQuery = useQuery({
    queryKey: ['landing', 'solutions'],
    queryFn: () => api.get('/solutions?size=3'),
  });

  const featuredChallenges = challengesQuery.data?.content ?? [];
  const featuredSolutions = solutionsQuery.data?.content ?? [];

  return (
    <div>
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1 text-xs font-medium text-[var(--text-muted)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                <span>Applied Collaboration · Real-World Execution</span>
              </div>

              <h1 className="mt-5 text-3xl font-bold tracking-tight text-[var(--text)] sm:text-5xl">
                Where challenges meet builders and become measurable solutions.
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
                SYNERGIA connects organizations facing real engineering, civic, climate, and
                public-interest problems with capable teams who execute inside structured workspaces
                and publish evidence-verified outcomes.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button size="lg" asChild>
                  <Link to="/challenges">
                    Explore Challenges
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link to={isAuthenticated ? '/organizations/new' : '/register'}>
                    Publish a Challenge
                  </Link>
                </Button>
                <Button size="lg" variant="ghost" asChild>
                  <Link to="/solutions">View Impact Registry</Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <Card className="overflow-hidden border-[var(--border-strong)] bg-[var(--bg)]">
                <div className="border-b border-[var(--border)] bg-[var(--surface)] px-5 py-4 flex items-center justify-between">
                  <SynergiaLogo variant="lockup" height={24} />
                  <Badge variant="accent">Live Workflow</Badge>
                </div>
                <CardContent className="space-y-4 pt-5 text-sm">
                  <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-3.5">
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span>CivicGrid Digital Lab · VERIFIED</span>
                      <span>Rubric 100% Weighted</span>
                    </div>
                    <p className="mt-1 font-semibold text-[var(--text)]">
                      Offline-First Emergency Shelter Intake &amp; Municipal Sync Protocol
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-2.5">
                      <p className="text-lg font-bold text-[var(--text)]">3</p>
                      <p className="text-[11px] text-[var(--text-muted)]">Milestones</p>
                    </div>
                    <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-2.5">
                      <p className="text-lg font-bold text-[var(--text)]">ADR</p>
                      <p className="text-[11px] text-[var(--text-muted)]">Decision Logs</p>
                    </div>
                    <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-2.5">
                      <p className="text-lg font-bold text-[var(--success)]">Verified</p>
                      <p className="text-[11px] text-[var(--text-muted)]">Impact Metrics</p>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    Transparent collaboration from initial application to peer-reviewed
                    deliverables—no black-box AI scoring, no payment intermediation.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text)]">
              Built for accountable collaboration
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Every challenge moves through four verifiable stages with clear role boundaries.
            </p>
          </div>
          <Button variant="ghost" asChild>
            <Link to="/how-it-works">
              Read full methodology <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step}>
                <CardContent className="pt-5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-[var(--text-muted)]">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 font-semibold text-[var(--text)]">{item.title}</h3>
                  <p className="mt-2 text-sm text-[var(--text-muted)]">{item.body}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text)]">
              Active Open Challenges
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Accepting applications across software systems, civic infrastructure, climate, and
              open health.
            </p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link to="/challenges">View all challenges</Link>
          </Button>
        </div>

        {challengesQuery.isLoading ? (
          <div className="mt-6">
            <PageSkeleton cards={3} />
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {featuredChallenges.map((c) => (
              <ChallengeCard key={c.id} challenge={c} />
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-[var(--border)] bg-[var(--surface)] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--text)]">
                Verified Solution Outcomes
              </h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Published solutions distinguish clearly between sample demo items and confirmed
                field outcomes.
              </p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/solutions">Explore all solutions</Link>
            </Button>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {featuredSolutions.map((sol) => (
              <Card key={sol.id} className="flex flex-col justify-between">
                <CardContent className="pt-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="success" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      {sol.verificationStatus?.replaceAll('_', ' ')}
                    </Badge>
                    {sol.sampleDemo && <Badge variant="warning">Sample Demo</Badge>}
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-[var(--text)]">
                    <Link to={`/solutions/${sol.slug}`} className="hover:text-[var(--accent)]">
                      {sol.title}
                    </Link>
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {sol.organizationName ? `${sol.organizationName} · ` : ''}Team {sol.teamName}
                  </p>
                  <p className="mt-2.5 line-clamp-3 text-sm text-[var(--text-muted)]">
                    {sol.outcomeSummary}
                  </p>
                  {sol.impactMetrics?.[0] && (
                    <div className="mt-4 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-xs">
                      <span className="text-[var(--text-muted)]">
                        {sol.impactMetrics[0].metricName}:{' '}
                      </span>
                      <strong className="text-[var(--text)]">
                        {sol.impactMetrics[0].metricValue} {sol.impactMetrics[0].unit}
                      </strong>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
