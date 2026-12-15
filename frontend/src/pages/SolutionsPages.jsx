import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, ExternalLink, Search, ShieldCheck, Users } from 'lucide-react';
import { api } from '@/lib/api/client';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import { EmptyState, ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';

export function SolutionsPage() {
  const [search, setSearch] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('ALL');

  const solutionsQuery = useQuery({
    queryKey: ['solutions', { search, verificationFilter }],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (verificationFilter !== 'ALL') params.set('verificationStatus', verificationFilter);
      params.set('size', '20');
      return api.get(`/solutions?${params.toString()}`);
    },
  });

  const items = solutionsQuery.data?.content ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
          Public Impact Registry
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Verified prototypes and completed field deliverables built on SYNERGIA, labeled honestly
          by verification state and baseline evidence.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <Input
            aria-label="Search published solutions"
            placeholder="Search solutions, outcomes, organizations…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            'ALL',
            'PLATFORM_VERIFIED',
            'PUBLISHER_CONFIRMED',
            'EVIDENCE_ATTACHED',
            'SELF_REPORTED',
          ].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setVerificationFilter(status)}
              className={`rounded-full px-3 py-1 font-medium transition-colors ${
                verificationFilter === status
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {status === 'ALL' ? 'All statuses' : status.replaceAll('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {solutionsQuery.isLoading ? (
        <div className="mt-8">
          <PageSkeleton cards={3} />
        </div>
      ) : solutionsQuery.isError ? (
        <div className="mt-8">
          <ErrorState
            message={solutionsQuery.error?.message || 'Unable to load solutions.'}
            onRetry={() => solutionsQuery.refetch()}
          />
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No published solutions match this view"
            description="Adjust search terms or verification status filters."
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((sol) => (
            <Card key={sol.id} className="flex flex-col justify-between">
              <CardContent className="pt-5 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={statusToBadgeVariant(sol.verificationStatus)}>
                    {sol.verificationStatus?.replaceAll('_', ' ')}
                  </Badge>
                  {sol.sampleDemo && <Badge variant="warning">Sample Demo</Badge>}
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-[var(--text)] leading-snug">
                    <Link to={`/solutions/${sol.slug}`} className="hover:text-[var(--accent)]">
                      {sol.title}
                    </Link>
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {sol.organizationSlug ? (
                      <>
                        <Link
                          to={`/organizations/${sol.organizationSlug}`}
                          className="hover:underline"
                        >
                          {sol.organizationName}
                        </Link>{' '}
                        ·{' '}
                      </>
                    ) : sol.organizationName ? (
                      `${sol.organizationName} · `
                    ) : null}
                    Team {sol.teamName}
                  </p>
                </div>

                <p className="line-clamp-3 text-sm text-[var(--text-muted)]">
                  {sol.outcomeSummary}
                </p>

                {sol.impactMetrics?.length > 0 && (
                  <div className="space-y-1.5 border-t border-[var(--border)] pt-3">
                    {sol.impactMetrics.slice(0, 2).map((m) => (
                      <div key={m.id} className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-muted)]">{m.metricName}</span>
                        <span className="font-semibold text-[var(--text)]">
                          {m.metricValue} {m.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>Published {formatDate(sol.publishedAt)}</span>
                  <Link
                    to={`/solutions/${sol.slug}`}
                    className="font-medium text-[var(--accent)] hover:underline"
                  >
                    Case study →
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function SolutionDetailPage() {
  const { slug } = useParams();
  const qc = useQueryClient();
  const { toast } = useToast();

  const detailQuery = useQuery({
    queryKey: ['solutions', 'slug', slug],
    queryFn: () => api.get(`/solutions/by-slug/${slug}`),
  });

  const confirmMutation = useMutation({
    mutationFn: () =>
      api.post(`/solutions/${detailQuery.data.id}/confirm`, {
        verificationStatus: 'PUBLISHER_CONFIRMED',
        confirmedMetricIds: (detailQuery.data.impactMetrics || []).map((m) => m.id),
      }),
    onSuccess: () => {
      toast({ title: 'Solution & metrics confirmed', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['solutions', 'slug', slug] });
      qc.invalidateQueries({ queryKey: ['solutions'] });
    },
    onError: (err) => {
      toast({ title: 'Confirmation failed', description: err.message, variant: 'danger' });
    },
  });

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageSkeleton cards={2} />
      </div>
    );
  }

  if (detailQuery.isError) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <ErrorState
          message={detailQuery.error?.message || 'Unable to load solution.'}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const sol = detailQuery.data;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <Link
          to="/solutions"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Impact Registry
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge variant={statusToBadgeVariant(sol.verificationStatus)}>
            <ShieldCheck className="mr-1 h-3 w-3" />
            {sol.verificationStatus?.replaceAll('_', ' ')}
          </Badge>
          {sol.sampleDemo && <Badge variant="warning">Sample Demo Record</Badge>}
          <Badge variant="outline">{sol.visibility}</Badge>
        </div>

        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[var(--text)]">{sol.title}</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Built by <strong className="text-[var(--text)]">{sol.teamName}</strong> for{' '}
          <Link
            to={`/challenges/${sol.challengeSlug}`}
            className="font-medium text-[var(--accent)] hover:underline"
          >
            {sol.challengeTitle}
          </Link>
          {sol.organizationSlug ? (
            <>
              {' '}
              sponsored by{' '}
              <Link
                to={`/organizations/${sol.organizationSlug}`}
                className="font-medium text-[var(--accent)] hover:underline"
              >
                {sol.organizationName}
              </Link>
            </>
          ) : sol.organizationName ? (
            <> sponsored by {sol.organizationName}</>
          ) : null}
        </p>

        {sol.canPublisherConfirm && (
          <div className="mt-4">
            <Button onClick={() => confirmMutation.mutate()} disabled={confirmMutation.isPending}>
              <CheckCircle2 className="h-4 w-4" />
              {confirmMutation.isPending
                ? 'Confirming…'
                : 'Confirm Solution & Impact Metrics as Publisher'}
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Outcome Summary &amp; Context</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-[var(--text)] leading-relaxed">
              <div>
                <h3 className="font-semibold text-[var(--text)]">Delivered Outcome</h3>
                <p className="mt-1 whitespace-pre-line text-[var(--text-muted)]">
                  {sol.outcomeSummary}
                </p>
              </div>
              {sol.validationNotes && (
                <div>
                  <h3 className="font-semibold text-[var(--text)]">
                    Validation &amp; Pilot Evidence
                  </h3>
                  <p className="mt-1 whitespace-pre-line text-[var(--text-muted)]">
                    {sol.validationNotes}
                  </p>
                </div>
              )}
              {sol.lessonsLearned && (
                <div>
                  <h3 className="font-semibold text-[var(--text)]">Lessons Learned</h3>
                  <p className="mt-1 whitespace-pre-line text-[var(--text-muted)]">
                    {sol.lessonsLearned}
                  </p>
                </div>
              )}
              {sol.futureWork && (
                <div>
                  <h3 className="font-semibold text-[var(--text)]">Next Phase / Future Work</h3>
                  <p className="mt-1 whitespace-pre-line text-[var(--text-muted)]">
                    {sol.futureWork}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Measurable Impact Metrics</CardTitle>
            </CardHeader>
            <CardContent>
              {!sol.impactMetrics?.length ? (
                <p className="text-sm text-[var(--text-muted)]">
                  No structured impact metrics attached yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {sol.impactMetrics.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold text-[var(--text)]">{m.metricName}</h3>
                        <Badge variant={statusToBadgeVariant(m.verificationStatus)}>
                          {m.verificationStatus?.replaceAll('_', ' ')}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xl font-bold text-[var(--accent)]">
                        {m.metricValue}{' '}
                        <span className="text-sm font-normal text-[var(--text-muted)]">
                          {m.unit}
                        </span>
                      </p>
                      <div className="mt-2 space-y-1 text-xs text-[var(--text-muted)]">
                        {m.baselineValue && (
                          <p>
                            Baseline:{' '}
                            <strong className="text-[var(--text)]">{m.baselineValue}</strong>
                          </p>
                        )}
                        <p>Measurement method: {m.measurementMethod}</p>
                        {m.evidenceUrl && (
                          <a
                            href={m.evidenceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                          >
                            Inspect evidence source <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4 text-[var(--accent)]" /> Contributing Team
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {sol.teamMembers?.map((tm) => (
                <div
                  key={tm.userId}
                  className="border-b border-[var(--border)] pb-2.5 last:border-none last:pb-0"
                >
                  <Link
                    to={`/builders/${tm.username}`}
                    className="font-medium text-sm text-[var(--text)] hover:text-[var(--accent)]"
                  >
                    {tm.displayName}
                  </Link>
                  <p className="text-xs text-[var(--text-muted)]">
                    {tm.role?.replaceAll('_', ' ')}
                  </p>
                  {tm.responsibilities && (
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">{tm.responsibilities}</p>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Original Challenge &amp; Evaluation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-[var(--text-muted)]">
              <p className="line-clamp-5">{sol.originalProblemStatement}</p>
              {sol.evaluationOutcome && (
                <p>
                  Evaluation outcome:{' '}
                  <strong className="text-[var(--text)]">{sol.evaluationOutcome}</strong>
                </p>
              )}
              {sol.evaluationNote && <p>{sol.evaluationNote}</p>}
              {sol.demoUrl && (
                <Button variant="outline" size="sm" className="w-full" asChild>
                  <a href={sol.demoUrl} target="_blank" rel="noopener noreferrer">
                    Open Demo <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
