import { Link } from 'react-router-dom';
import { ArrowRight, Award, FileCheck2, Lock, Scale, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, SectionHeader, ShowcaseBadge, VerificationBadge } from '@/components/ui/primitives';
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/feedback/Feedback';
import { formatMetricValue } from '@/lib/formatters';

export function SolutionsAndTrustSections({ solutionsQuery, isAuthenticated }) {
  const solutions = solutionsQuery.data?.content || [];

  return (
    <>
      <section className="bg-[var(--bg-surface)] py-12 sm:py-16">
        <div className="synergia-container space-y-8">
          <SectionHeader
            title="Published solutions with transparent proof"
            description="Completed team projects showing measured results, how they were checked, and who built them."
            actions={
              <Button asChild variant="outline" size="sm">
                <Link to="/solutions">Browse verified solutions</Link>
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
          ) : solutions.length === 0 ? (
            <EmptyState
              title="No published solutions yet"
              description="Once teams complete workspaces and pass rubric evaluation, their documented outcomes appear here."
              action={
                <Button asChild variant="outline" size="sm">
                  <Link to="/challenges">Explore open challenges</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {solutions.map((sol) => (
                <Card
                  key={sol.id}
                  variant="interactive"
                  className="flex min-w-0 flex-col justify-between p-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <VerificationBadge
                        status={sol.verificationStatus}
                        showcase={Boolean(sol.sampleDemo)}
                      />
                      {sol.sampleDemo ? <ShowcaseBadge kind="solution" /> : null}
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
                      <div className="min-w-0 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-2.5 text-xs space-y-1">
                        {sol.impactMetrics.slice(0, 2).map((m) => (
                          <div
                            key={m.id}
                            className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5"
                          >
                            <span className="min-w-0 truncate text-[var(--text-secondary)]">
                              {m.metricName}
                            </span>
                            <span className="shrink-0 font-mono font-semibold text-[var(--text-primary)] tnum">
                              {formatMetricValue(m.metricValue, m.unit)}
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

      <section className="py-12 sm:py-14">
        <div className="synergia-container space-y-8">
          <SectionHeader
            title="Built to protect your team, privacy, and credit"
            actions={
              <Button asChild variant="outline" size="sm">
                <Link to="/trust-and-safety">Read Trust, Safety &amp; Verification Policy</Link>
              </Button>
            }
          />

          <div className="grid gap-6 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                Icon: Lock,
                title: 'Private Team Spaces',
                body: 'Workspaces, files, and discussions are restricted strictly to your team, project organizers, and reviewers.',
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
                body: 'Flag anything concerning privately. Moderators review every report without sharing who raised it.',
              },
            ].map((item) => {
              const Icon = item.Icon;
              return (
                <div key={item.title} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="synergia-container">
          <Card variant="elevated" className="p-8 sm:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl space-y-2">
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  Ready to publish a problem or join a project team?
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  Join as a builder to contribute to open briefs, or create an organization console
                  to publish challenges and review finished work.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Button asChild size="lg">
                  <Link to="/challenges">
                    <Award className="h-4 w-4" aria-hidden="true" />
                    Browse Open Challenges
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
    </>
  );
}
