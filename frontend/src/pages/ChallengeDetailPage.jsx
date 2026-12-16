import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Award, Calendar, Flag, Scale, Shield, Users } from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { applicationSchema } from '@/lib/validation/schemas';
import { Button } from '@/components/ui/button';
import { FormField, Input, SelectNative, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  KeyValueList,
  ProgressBar,
  ShowcaseBadge,
  ShowcaseNotice,
  VerificationBadge,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/overlay';
import { ErrorState, InlineAlert, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { formatDate, formatMoneyMinor, humanizeToken } from '@/lib/formatters';
import { usePageMeta } from '@/lib/seo';

export function ChallengeDetailPage() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [applyOpen, setApplyOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');

  const challengeQuery = useQuery({
    queryKey: ['challenge', idOrSlug],
    queryFn: () => {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        idOrSlug
      );
      return api.get(isUuid ? `/challenges/${idOrSlug}` : `/challenges/by-slug/${idOrSlug}`);
    },
  });

  const challenge = challengeQuery.data;
  usePageMeta({
    title: challenge?.title || 'Challenge Brief',
    description: challenge?.summary,
  });

  const myTeamsQuery = useQuery({
    queryKey: ['teams', 'mine', 'for-apply'],
    queryFn: () => api.get('/users/me/workspaces'),
    enabled: isAuthenticated && applyOpen,
  });

  const recommendedBuildersQuery = useQuery({
    queryKey: ['challenge', challenge?.id, 'recommended-builders'],
    queryFn: () => api.get(`/challenges/${challenge.id}/recommended-builders`),
    enabled: Boolean(challenge?.id && challenge?.canManage),
  });

  const form = useForm({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      motivation: '',
      relevantExperience: '',
      proposedContribution: '',
      availabilityNote: '10-15 hours/week',
      preferredTeamId: '',
    },
  });

  const applyMutation = useMutation({
    mutationFn: (payload) => api.post(`/challenges/${challenge.id}/applications`, payload),
    onSuccess: () => {
      notify({
        title: 'Application submitted',
        description: 'The challenge organization will review your fit, skills, and availability.',
        tone: 'success',
      });
      setApplyOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['challenge', idOrSlug] });
      queryClient.invalidateQueries({ queryKey: ['applications', 'mine'] });
      queryClient.invalidateQueries({ queryKey: ['builder', 'dashboard'] });
    },
    onError: (err) => {
      notify({
        title: 'Could not submit application',
        description: err.message,
        tone: 'danger',
      });
    },
  });

  const reportMutation = useMutation({
    mutationFn: (payload) => api.post(`/challenges/${challenge.id}/report`, payload),
    onSuccess: () => {
      notify({
        title: 'Confidential report filed',
        description: 'A moderator will review this challenge under SYNERGIA safety guidelines.',
        tone: 'success',
      });
      setReportOpen(false);
      setReportReason('');
      setReportDetails('');
    },
    onError: (err) => {
      notify({
        title: 'Could not file report',
        description: err.message,
        tone: 'danger',
      });
    },
  });

  if (challengeQuery.isLoading) {
    return (
      <div className="synergia-container py-10">
        <PageSkeleton rows={4} />
      </div>
    );
  }

  if (challengeQuery.isError || !challenge) {
    return (
      <div className="synergia-container py-10">
        <ErrorState
          title="Challenge not found or unavailable"
          message={challengeQuery.error?.message}
          onRetry={() => challengeQuery.refetch()}
        />
      </div>
    );
  }

  const org = challenge.publisher;
  const hasOrg = Boolean(org?.organizationSlug && org?.organizationName);
  const canApply =
    challenge.status === 'PUBLISHED' && !challenge.myApplicationStatus && !challenge.canManage;
  const eligibleTeams = (myTeamsQuery.data || []).filter((w) => w.challengeId === challenge.id);
  const grantSummary =
    challenge.rewardAmountMinor != null
      ? `${formatMoneyMinor(challenge.rewardAmountMinor, challenge.rewardCurrency)} (off-platform)`
      : challenge.rewardDescription || null;
  const criteria = challenge.evaluationCriteria || [];

  return (
    <div className="synergia-container py-8 sm:py-10 space-y-6">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]"
      >
        <Link
          to="/challenges"
          className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Challenges</span>
        </Link>
        <span>/</span>
        <span>{challenge.categoryName}</span>
        <span>/</span>
        <span className="truncate max-w-xs text-[var(--text-secondary)]">{challenge.title}</span>
      </nav>

      {challenge.showcase ? (
        <ShowcaseNotice
          title="Illustrative Showcase Challenge"
          description="This brief is part of the seeded showcase catalog demonstrating structured requirements, rubrics, and timelines."
        />
      ) : null}

      {/* Brief Header */}
      <header className="space-y-4 border-b border-[var(--border-hairline)] pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={statusToBadgeVariant(challenge.status)}>
            {humanizeToken(challenge.status)}
          </Badge>
          {challenge.showcase ? <ShowcaseBadge kind="challenge" /> : null}
          <Badge variant="outline">{challenge.categoryName}</Badge>
          <Badge variant="outline">{humanizeToken(challenge.difficulty)}</Badge>
          <Badge variant="outline">{humanizeToken(challenge.participationMode)}</Badge>
          {challenge.blindEvaluation ? (
            <Badge variant="accent">
              <Shield className="h-3 w-3" aria-hidden="true" />
              Blind Evaluation
            </Badge>
          ) : null}
          {challenge.myApplicationStatus ? (
            <Badge variant={statusToBadgeVariant(challenge.myApplicationStatus)}>
              Application: {humanizeToken(challenge.myApplicationStatus)}
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl space-y-2.5">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              {challenge.title}
            </h1>
            <p className="text-base leading-relaxed text-[var(--text-secondary)]">
              {challenge.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {challenge.canManage && hasOrg ? (
              <>
                <Button asChild variant="outline" size="sm">
                  <Link to={`/org/${org.organizationSlug}/challenges/${challenge.id}/edit`}>
                    Edit Brief
                  </Link>
                </Button>
                <Button asChild size="sm">
                  <Link to={`/org/${org.organizationSlug}/challenges/${challenge.id}/applications`}>
                    Review Applications
                  </Link>
                </Button>
              </>
            ) : null}

            {canApply ? (
              <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
                <DialogTrigger asChild>
                  <Button
                    size="lg"
                    onClick={(e) => {
                      if (!isAuthenticated) {
                        e.preventDefault();
                        navigate(
                          `/login?redirect=${encodeURIComponent(location.pathname + location.search)}`
                        );
                      }
                    }}
                  >
                    Apply to Challenge
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-xl">
                  <DialogHeader>
                    <DialogTitle>Apply to {challenge.title}</DialogTitle>
                    <DialogDescription>
                      Plain, honest answers work best; no formal cover letter is needed. Tell the
                      organizer how you&apos;d like to help and how many hours you have.
                    </DialogDescription>
                  </DialogHeader>

                  <form
                    className="space-y-4"
                    onSubmit={form.handleSubmit((vals) => {
                      applyMutation.mutate({
                        motivation: vals.motivation,
                        relevantExperience: vals.relevantExperience || null,
                        proposedContribution: vals.proposedContribution,
                        availabilityNote: vals.availabilityNote,
                        preferredTeamId: vals.preferredTeamId || null,
                      });
                    })}
                  >
                    <FormField
                      label="Motivation & Problem Fit"
                      htmlFor="apply-motivation"
                      required
                      error={form.formState.errors.motivation?.message}
                    >
                      <Textarea
                        id="apply-motivation"
                        placeholder="Describe why this problem fits your engineering, design, or domain experience..."
                        {...form.register('motivation')}
                      />
                    </FormField>

                    <FormField
                      label="Relevant Experience (optional)"
                      htmlFor="apply-exp"
                      error={form.formState.errors.relevantExperience?.message}
                    >
                      <Textarea
                        id="apply-exp"
                        className="min-h-[76px]"
                        placeholder="Relevant production deployments, civic pilots, or research..."
                        {...form.register('relevantExperience')}
                      />
                    </FormField>

                    <FormField
                      label="Proposed Contribution"
                      htmlFor="apply-contrib"
                      required
                      error={form.formState.errors.proposedContribution?.message}
                    >
                      <Textarea
                        id="apply-contrib"
                        className="min-h-[76px]"
                        placeholder="Concrete subsystem, analysis, or deliverables you can own..."
                        {...form.register('proposedContribution')}
                      />
                    </FormField>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <FormField
                        label="Availability"
                        htmlFor="apply-availability"
                        required
                        error={form.formState.errors.availabilityNote?.message}
                      >
                        <Input
                          id="apply-availability"
                          placeholder="e.g. 12 hrs/week"
                          {...form.register('availabilityNote')}
                        />
                      </FormField>

                      {eligibleTeams.length > 0 ? (
                        <FormField label="Preferred Team (optional)" htmlFor="apply-team">
                          <SelectNative id="apply-team" {...form.register('preferredTeamId')}>
                            <option value="">Assign me to a team</option>
                            {eligibleTeams.map((w) => (
                              <option key={w.teamId} value={w.teamId}>
                                {w.teamName}
                              </option>
                            ))}
                          </SelectNative>
                        </FormField>
                      ) : null}
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" loading={applyMutation.isPending}>
                        Submit Application
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            ) : challenge.myApplicationStatus ? (
              <Button asChild variant="outline">
                <Link to="/applications">View My Application</Link>
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Main Structured Specification */}
        <div className="lg:col-span-8 space-y-8">
          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Problem Statement</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
              {challenge.problemStatement}
            </p>
          </section>

          {challenge.backgroundContext ? (
            <section className="space-y-2.5 border-t border-[var(--border-hairline)] pt-6">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Background &amp; Field Context
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                {challenge.backgroundContext}
              </p>
            </section>
          ) : null}

          <div className="grid gap-6 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-2">
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Desired Outcome
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                {challenge.desiredOutcome}
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Expected Deliverables
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                {challenge.expectedDeliverables}
              </p>
            </section>
          </div>

          {challenge.constraintsText || challenge.eligibilityRequirements ? (
            <div className="grid gap-6 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-2">
              {challenge.constraintsText ? (
                <section className="space-y-2">
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    Operational Constraints
                  </h2>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                    {challenge.constraintsText}
                  </p>
                </section>
              ) : null}
              {challenge.eligibilityRequirements ? (
                <section className="space-y-2">
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    Eligibility &amp; Participation
                  </h2>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                    {challenge.eligibilityRequirements}
                  </p>
                </section>
              ) : null}
            </div>
          ) : null}

          {/* Evaluation Rubric */}
          <section className="space-y-4 border-t border-[var(--border-hairline)] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  Evaluation Rubric
                </h2>
              </div>
              <Badge variant="accent" className="tnum">
                100% Weighted
              </Badge>
            </div>

            {criteria.length > 0 ? (
              <Card className="p-5 space-y-4">
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  {criteria.map((c, idx) => {
                    const colors = [
                      'bg-[var(--chart-1)]',
                      'bg-[var(--chart-2)]',
                      'bg-[var(--chart-3)]',
                      'bg-[var(--chart-4)]',
                    ];
                    return (
                      <div
                        key={c.id}
                        style={{ width: `${c.weightPercent}%` }}
                        className={colors[idx % colors.length]}
                        title={`${c.name}: ${c.weightPercent}%`}
                      />
                    );
                  })}
                </div>

                <div className="divide-y divide-[var(--border-hairline)]">
                  {criteria.map((c) => (
                    <div key={c.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {c.name}
                        </h3>
                        <span className="font-mono text-xs text-[var(--text-secondary)] tnum">
                          {c.weightPercent}% weight · max {c.maxScore} pts
                        </span>
                      </div>
                      {c.description ? (
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {c.description}
                        </p>
                      ) : null}
                      <ProgressBar value={c.weightPercent} label={`${c.name} weight`} />
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}
          </section>

          {/* Deterministic Recommended Builders (for managers) */}
          {challenge.canManage ? (
            <section className="space-y-4 border-t border-[var(--border-hairline)] pt-6">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  People Who Fit This Project
                </h2>
              </div>
              {recommendedBuildersQuery.data?.length ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {recommendedBuildersQuery.data.map((b) => (
                    <Card key={b.userId} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            to={`/builders/${b.username}`}
                            className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                          >
                            {b.displayName}
                          </Link>
                          <p className="text-xs text-[var(--text-muted)] line-clamp-1">
                            {b.headline}
                          </p>
                        </div>
                        <Badge variant="accent" className="tnum">
                          Score {b.matchScore}
                        </Badge>
                      </div>
                      <ul className="list-disc pl-4 space-y-0.5 text-xs text-[var(--text-secondary)]">
                        {b.reasons?.slice(0, 3).map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    </Card>
                  ))}
                </div>
              ) : (
                <InlineAlert
                  title="No opt-in matches available yet"
                  description="Only builders with matching skills who have opted in appear here."
                />
              )}
            </section>
          ) : null}
        </div>

        {/* Sticky Sidebar Execution Summary */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <Card>
            <CardHeader>
              <CardTitle>Challenge Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {hasOrg ? (
                <div className="rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-3 space-y-1.5">
                  <p className="text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    Published by
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/organizations/${org.organizationSlug}`}
                      className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                    >
                      {org.organizationName}
                    </Link>
                    <VerificationBadge status={org.verificationStatus || 'UNVERIFIED'} />
                  </div>
                </div>
              ) : null}

              <KeyValueList
                items={[
                  {
                    label: 'Max team size',
                    value: (
                      <span className="inline-flex items-center gap-1">
                        <Users
                          className="h-3.5 w-3.5 text-[var(--text-muted)]"
                          aria-hidden="true"
                        />
                        {challenge.maxTeamSize || 1} members
                      </span>
                    ),
                  },
                  {
                    label: 'Applications close',
                    value: challenge.applicationClosesAt
                      ? formatDate(challenge.applicationClosesAt)
                      : 'Rolling',
                  },
                  {
                    label: 'Deliverable due',
                    value: (
                      <span className="inline-flex items-center gap-1">
                        <Calendar
                          className="h-3.5 w-3.5 text-[var(--text-muted)]"
                          aria-hidden="true"
                        />
                        {challenge.dueAt ? formatDate(challenge.dueAt) : 'Flexible'}
                      </span>
                    ),
                  },
                  {
                    label: 'Resubmissions',
                    value: challenge.allowResubmission ? 'Allowed (v1, v2+)' : 'Single final build',
                  },
                ]}
              />

              {challenge.requiredSkills?.length > 0 ? (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-medium text-[var(--text-muted)]">Required skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {challenge.requiredSkills.map((sk) => (
                      <Badge
                        key={sk.slug}
                        variant={sk.importance === 'REQUIRED' ? 'accent' : 'outline'}
                      >
                        {sk.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              {grantSummary ? (
                <div className="rounded-[var(--radius-md)] border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sponsor Grant or Stipend (Direct)</span>
                  </div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">{grantSummary}</p>
                  <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {challenge.rewardTerms ||
                      'Arranged directly between the sponsoring organization and selected contributors. SYNERGIA never holds or transfers funds.'}
                  </p>
                </div>
              ) : null}

              {isAuthenticated ? (
                <Dialog open={reportOpen} onOpenChange={setReportOpen}>
                  <DialogTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start"
                    >
                      <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                      Report safety or policy issue
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Report Challenge Confidentially</DialogTitle>
                      <DialogDescription>
                        Your reporter identity is protected from challenge managers and reviewed
                        solely by SYNERGIA moderators.
                      </DialogDescription>
                    </DialogHeader>
                    <form
                      className="space-y-4"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!reportReason.trim()) return;
                        reportMutation.mutate({
                          reason: reportReason.trim(),
                          details: reportDetails.trim() || null,
                        });
                      }}
                    >
                      <FormField label="Reason" htmlFor="report-reason" required>
                        <Input
                          id="report-reason"
                          required
                          minLength={5}
                          placeholder="e.g. Misleading prize claim or unsafe data requirement"
                          value={reportReason}
                          onChange={(e) => setReportReason(e.target.value)}
                        />
                      </FormField>
                      <FormField label="Additional Context (optional)" htmlFor="report-details">
                        <Textarea
                          id="report-details"
                          placeholder="Specific clauses, URLs, or timeline concerns..."
                          value={reportDetails}
                          onChange={(e) => setReportDetails(e.target.value)}
                        />
                      </FormField>
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setReportOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button type="submit" loading={reportMutation.isPending}>
                          Submit Report
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
