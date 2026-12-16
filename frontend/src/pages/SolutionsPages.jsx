import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Award, CheckCircle2, ExternalLink, Search, X } from 'lucide-react';
import { api } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Pagination,
  VerificationBadge,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import {
  CardGridSkeleton,
  EmptyState,
  ErrorState,
  InlineAlert,
  PageSkeleton,
  useToast,
} from '@/components/feedback/Feedback';
import { cn } from '@/lib/utils';
import { formatDate, formatMetricValue, humanizeToken } from '@/lib/formatters';
import { usePageMeta } from '@/lib/seo';

const VERIFICATION_FILTER_OPTIONS = [
  { key: '', label: 'ALL PROVENANCE' },
  { key: 'PLATFORM_VERIFIED', label: 'PLATFORM VERIFIED' },
  { key: 'PUBLISHER_CONFIRMED', label: 'PUBLISHER CONFIRMED' },
  { key: 'EVIDENCE_ATTACHED', label: 'EVIDENCE ATTACHED' },
];

export function SolutionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get('q') || '';
  const status = searchParams.get('verificationStatus') || '';
  const page = Number(searchParams.get('page') || 0);
  const [searchText, setSearchText] = useState(qParam);

  useEffect(() => {
    setSearchText(qParam);
  }, [qParam]);

  useEffect(() => {
    if (searchText === qParam) return undefined;
    const handle = window.setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (searchText.trim()) {
            next.set('q', searchText.trim());
          } else {
            next.delete('q');
          }
          next.delete('page');
          return next;
        },
        { replace: true }
      );
    }, 180);
    return () => window.clearTimeout(handle);
  }, [searchText, qParam, setSearchParams]);

  const queryString = (() => {
    const p = new URLSearchParams();
    if (qParam) p.set('q', qParam);
    if (status) p.set('verificationStatus', status);
    p.set('page', String(page));
    p.set('size', '12');
    return p.toString();
  })();

  const solutionsQuery = useQuery({
    queryKey: ['solutions', 'list', queryString],
    queryFn: () => api.get(`/solutions?${queryString}`),
    placeholderData: (prev) => prev,
  });

  const updateParam = (key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (key !== 'q' && searchText.trim()) {
        next.set('q', searchText.trim());
      }
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
      if (key !== 'page') next.delete('page');
      return next;
    });
  };

  const data = solutionsQuery.data;
  const items = data?.content || [];

  return (
    <div className="synergia-container py-10 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-hairline)] pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Public Impact Registry
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Accepted deliverables, validation methods, and measurable outcomes published with
            explicit verification provenance.
          </p>
        </div>
        {data ? (
          <Badge variant="outline" className="self-start sm:self-auto tnum">
            {data.totalElements} published solution{data.totalElements === 1 ? '' : 's'}
          </Badge>
        ) : null}
      </div>

      {/* Provenance Legend */}
      <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <span className="font-semibold text-[var(--text-primary)]">Verification badges:</span>
        <div className="flex items-center gap-1.5">
          <VerificationBadge status="PLATFORM_VERIFIED" />
          <span>Tested &amp; checked on site</span>
        </div>
        <div className="flex items-center gap-1.5">
          <VerificationBadge status="PUBLISHER_CONFIRMED" />
          <span>Confirmed by project owner</span>
        </div>
        <div className="flex items-center gap-1.5">
          <VerificationBadge status="EVIDENCE_ATTACHED" />
          <span>Supporting proof attached</span>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search solutions, teams, organizations..."
              aria-label="Search published solutions"
              className="pl-9 pr-8"
            />
            {searchText ? (
              <button
                type="button"
                onClick={() => {
                  setSearchText('');
                  updateParam('q', '');
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Filter by verification tier"
          >
            {VERIFICATION_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.key || 'ALL'}
                type="button"
                onClick={() => updateParam('verificationStatus', opt.key)}
                className={cn(
                  'rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  status === opt.key
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {solutionsQuery.isLoading ? (
        <CardGridSkeleton count={4} columns="md:grid-cols-2" />
      ) : solutionsQuery.isError ? (
        <ErrorState
          message={solutionsQuery.error?.message || 'Unable to load solutions.'}
          onRetry={() => solutionsQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Award className="h-5 w-5" aria-hidden="true" />}
          title="No published solutions match this filter"
          description="Try clearing verification filters or adjusting your search query."
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearchText('');
                setSearchParams({});
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((sol) => (
              <Card
                key={sol.id}
                variant="interactive"
                className="flex flex-col justify-between p-6"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <VerificationBadge status={sol.verificationStatus} />
                      {sol.sampleDemo ? <Badge variant="outline">Sample Demo</Badge> : null}
                    </div>
                    <span className="text-xs text-[var(--text-muted)]">
                      {sol.publishedAt ? formatDate(sol.publishedAt) : ''}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold leading-snug text-[var(--text-primary)]">
                      <Link to={`/solutions/${sol.slug}`} className="hover:text-[var(--accent)]">
                        {sol.title}
                      </Link>
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Built by{' '}
                      <span className="font-medium text-[var(--text-secondary)]">
                        {sol.teamName}
                      </span>
                      {sol.organizationSlug ? (
                        <>
                          {' · Challenge by '}
                          <Link
                            to={`/organizations/${sol.organizationSlug}`}
                            className="font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline"
                          >
                            {sol.organizationName}
                          </Link>
                        </>
                      ) : null}
                    </p>
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {sol.outcomeSummary}
                  </p>

                  {sol.impactMetrics?.length ? (
                    <div
                      className={cn(
                        'grid gap-2 pt-1',
                        sol.impactMetrics.length === 1 ? 'grid-cols-1' : 'sm:grid-cols-2'
                      )}
                    >
                      {sol.impactMetrics.slice(0, 4).map((m) => (
                        <div
                          key={m.id}
                          className="rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-2.5 text-xs"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="min-w-0 truncate text-[var(--text-secondary)]">
                              {m.metricName}
                            </span>
                            <span className="shrink-0 whitespace-nowrap font-mono font-semibold text-[var(--text-primary)] tnum">
                              {formatMetricValue(m.metricValue, m.unit)}
                            </span>
                          </div>
                          {m.baselineValue ? (
                            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                              Baseline: {m.baselineValue}
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3 text-xs">
                  <span className="text-[var(--text-muted)]">{sol.categoryName}</span>
                  <Link
                    to={`/solutions/${sol.slug}`}
                    className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                  >
                    <span>Case study</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            onPageChange={(nextPage) => updateParam('page', String(nextPage))}
          />
        </>
      )}
    </div>
  );
}

export function SolutionDetailPage() {
  const { idOrSlug } = useParams();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const solQuery = useQuery({
    queryKey: ['solution', idOrSlug],
    queryFn: () => {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        idOrSlug
      );
      return api.get(isUuid ? `/solutions/${idOrSlug}` : `/solutions/by-slug/${idOrSlug}`);
    },
  });

  const confirmMutation = useMutation({
    mutationFn: () =>
      api.post(`/solutions/${solQuery.data.id}/confirm`, {
        verificationStatus: 'PUBLISHER_CONFIRMED',
        confirmedMetricIds: (solQuery.data.impactMetrics || []).map((m) => m.id),
      }),
    onSuccess: () => {
      notify({
        title: 'Solution verified by publisher',
        description: 'Verification status updated to Publisher Confirmed.',
        tone: 'success',
      });
      queryClient.invalidateQueries({ queryKey: ['solution', idOrSlug] });
    },
    onError: (err) => {
      notify({
        title: 'Confirmation failed',
        description: err.message,
        tone: 'danger',
      });
    },
  });

  const sol = solQuery.data;
  usePageMeta({
    title: sol?.title || 'Solution Case Study',
    description: sol?.outcomeSummary,
  });

  if (solQuery.isLoading) {
    return (
      <div className="synergia-container py-10">
        <PageSkeleton rows={3} />
      </div>
    );
  }

  if (solQuery.isError || !solQuery.data) {
    return (
      <div className="synergia-container py-10">
        <ErrorState
          title="Solution not found"
          message={solQuery.error?.message}
          onRetry={() => solQuery.refetch()}
        />
      </div>
    );
  }

  return (
    <div className="synergia-container py-10 space-y-8">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]"
      >
        <Link
          to="/solutions"
          className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Impact Registry</span>
        </Link>
        <span>/</span>
        <span className="truncate max-w-md text-[var(--text-secondary)]">{sol.title}</span>
      </nav>

      {sol.sampleDemo ? (
        <InlineAlert
          tone="info"
          title="Sample Demonstration Case Study"
          description="This entry is explicitly marked as a seeded reference demonstration illustrating SYNERGIA verification labels and evidence provenance."
        />
      ) : null}

      <header className="space-y-4 border-b border-[var(--border-hairline)] pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <VerificationBadge status={sol.verificationStatus} />
          {sol.sampleDemo ? <Badge variant="outline">Sample Demo</Badge> : null}
          {sol.evaluationOutcome ? (
            <Badge variant={statusToBadgeVariant(sol.evaluationOutcome)}>
              Rubric Outcome: {humanizeToken(sol.evaluationOutcome)}
            </Badge>
          ) : null}
          {sol.publishedAt ? (
            <span className="text-xs text-[var(--text-muted)]">
              Published {formatDate(sol.publishedAt)}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl space-y-2">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              {sol.title}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Delivered by{' '}
              <strong className="font-semibold text-[var(--text-primary)]">{sol.teamName}</strong>
              {sol.organizationSlug ? (
                <>
                  {' for challenge '}
                  <Link
                    to={`/challenges/${sol.challengeSlug}`}
                    className="font-medium text-[var(--accent)] hover:underline"
                  >
                    {sol.challengeTitle}
                  </Link>
                  {' ('}
                  <Link
                    to={`/organizations/${sol.organizationSlug}`}
                    className="hover:underline text-[var(--text-primary)]"
                  >
                    {sol.organizationName}
                  </Link>
                  {')'}
                </>
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {sol.demoUrl ? (
              <Button asChild variant="outline" size="sm">
                <a href={sol.demoUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Demo / Evidence</span>
                </a>
              </Button>
            ) : null}
            {sol.canPublisherConfirm && sol.verificationStatus !== 'PUBLISHER_CONFIRMED' ? (
              <Button
                type="button"
                size="sm"
                loading={confirmMutation.isPending}
                onClick={() => confirmMutation.mutate()}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Confirm Outcome as Publisher
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-8">
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Outcome Summary</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
              {sol.outcomeSummary}
            </p>
          </section>

          {sol.originalProblemStatement ? (
            <section className="space-y-2 border-t border-[var(--border-hairline)] pt-6">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Original Problem Statement
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                {sol.originalProblemStatement}
              </p>
            </section>
          ) : null}

          <div className="grid gap-6 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-2">
            {sol.validationNotes ? (
              <section className="space-y-1.5">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Validation Notes
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {sol.validationNotes}
                </p>
              </section>
            ) : null}
            {sol.lessonsLearned ? (
              <section className="space-y-1.5">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Lessons Learned
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {sol.lessonsLearned}
                </p>
              </section>
            ) : null}
          </div>

          {sol.futureWork ? (
            <section className="space-y-2 border-t border-[var(--border-hairline)] pt-6">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Recommended Next Steps
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {sol.futureWork}
              </p>
            </section>
          ) : null}

          {/* Measurable Impact Metrics */}
          <section className="space-y-4 border-t border-[var(--border-hairline)] pt-6">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Measurable Impact Metrics
            </h2>
            {sol.impactMetrics?.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {sol.impactMetrics.map((m) => (
                  <Card key={m.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {m.metricName}
                      </h3>
                      <VerificationBadge status={m.verificationStatus} showIcon={false} />
                    </div>
                    <p className="font-mono text-xl font-semibold text-[var(--accent)] tnum">
                      {String(m.metricValue ?? '').replace(/\+-/g, '±')}
                      {m.unit ? (
                        <span className="text-xs font-normal text-[var(--text-muted)]">
                          {String(m.unit).trim().startsWith('%')
                            ? m.unit.trim()
                            : ` ${m.unit.trim()}`}
                        </span>
                      ) : null}
                    </p>
                    {m.baselineValue ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        Baseline: {m.baselineValue}
                      </p>
                    ) : null}
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      Method: {m.measurementMethod}
                    </p>
                    {m.evidenceUrl ? (
                      <a
                        href={m.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                      >
                        <span>Inspect evidence link</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : null}
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                No structured impact metrics attached yet.
              </p>
            )}
          </section>
        </div>

        <aside className="lg:col-span-4 space-y-4">
          {sol.evaluationNote ? (
            <Card>
              <CardHeader>
                <CardTitle>Evaluator Decision Note</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {sol.evaluationNote}
                </p>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Contributing Builders</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(sol.teamMembers || []).map((member) => (
                <div key={member.userId} className="flex items-start gap-3">
                  <Avatar size="sm" name={member.displayName} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/builders/${member.username}`}
                        className="truncate text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                      >
                        {member.displayName}
                      </Link>
                      <Badge variant="outline">{humanizeToken(member.role)}</Badge>
                    </div>
                    {member.responsibilities ? (
                      <p className="text-xs text-[var(--text-muted)]">{member.responsibilities}</p>
                    ) : null}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {sol.milestones?.length ? (
            <Card>
              <CardHeader>
                <CardTitle>Executed Milestones</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {sol.milestones.map((ms, i) => (
                  <div
                    key={`${ms.title}-${i}`}
                    className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2 last:border-b-0 last:pb-0 text-xs"
                  >
                    <div>
                      <p className="font-medium text-[var(--text-primary)]">{ms.title}</p>
                      {ms.dueAt ? (
                        <p className="text-[var(--text-muted)]">Target {formatDate(ms.dueAt)}</p>
                      ) : null}
                    </div>
                    <Badge variant={statusToBadgeVariant(ms.status)}>
                      {humanizeToken(ms.status)}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
