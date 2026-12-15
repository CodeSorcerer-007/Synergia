import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Calendar, CheckCircle2, EyeOff, Flag, Layers, Send, Users } from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { formatDate, formatMinorMoney } from '@/lib/utils';
import { applicationSchema } from '@/lib/validation/schemas';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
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
import { PLATFORM_DEFAULTS } from '@/models/types';

export function ChallengeDetailPage() {
  const { slug } = useParams();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [applyOpen, setApplyOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading claim or safety concern');
  const [reportDetails, setReportDetails] = useState('');

  const challengeQuery = useQuery({
    queryKey: ['challenges', 'slug', slug],
    queryFn: () => api.get(`/challenges/by-slug/${slug}`),
  });

  const ch = challengeQuery.data;

  const recommendedBuildersQuery = useQuery({
    queryKey: ['challenges', ch?.id, 'recommended-builders'],
    queryFn: () => api.get(`/challenges/${ch.id}/recommended-builders`),
    enabled: Boolean(isAuthenticated && ch?.canManage && ch?.id),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      motivation: '',
      relevantExperience: '',
      proposedContribution: '',
      availabilityNote: '15 hrs/week',
      portfolioLinksText: '',
    },
  });

  const onApply = async (values) => {
    const links = (values.portfolioLinksText || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 6)
      .map((url, idx) => ({ label: `Link ${idx + 1}`, url }));

    try {
      await api.post(`/challenges/${ch.id}/applications`, {
        motivation: values.motivation,
        relevantExperience: values.relevantExperience || null,
        proposedContribution: values.proposedContribution,
        availabilityNote: values.availabilityNote,
        portfolioLinks: links,
      });
      toast({
        title: 'Application submitted',
        description: 'You can track status from My Applications.',
        variant: 'success',
      });
      setApplyOpen(false);
      reset();
      qc.invalidateQueries({ queryKey: ['challenges', 'slug', slug] });
      qc.invalidateQueries({ queryKey: ['users', 'me', 'applications'] });
    } catch (err) {
      toast({ title: 'Application failed', description: err.message, variant: 'danger' });
    }
  };

  const reportMutation = useMutation({
    mutationFn: () =>
      api.post(`/challenges/${ch.id}/report`, { reason: reportReason, details: reportDetails }),
    onSuccess: () => {
      toast({
        title: 'Report received',
        description: 'Moderators will review this privately.',
        variant: 'success',
      });
      setReportOpen(false);
      setReportDetails('');
    },
    onError: (err) => {
      toast({ title: 'Report failed', description: err.message, variant: 'danger' });
    },
  });

  if (challengeQuery.isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <PageSkeleton cards={3} />
      </div>
    );
  }

  if (challengeQuery.isError) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <ErrorState
          message={challengeQuery.error?.message || 'Unable to load challenge details.'}
          onRetry={() => challengeQuery.refetch()}
        />
      </div>
    );
  }

  const reward = formatMinorMoney(ch.rewardAmountMinor, ch.rewardCurrency);
  const canApply = ch.status === 'PUBLISHED' && !ch.myApplicationStatus && !ch.canManage;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <Link
          to="/challenges"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Challenges
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge variant={statusToBadgeVariant(ch.status)}>{ch.status?.replaceAll('_', ' ')}</Badge>
          <Badge variant="outline">{ch.categoryName}</Badge>
          <Badge variant="outline">{ch.difficulty}</Badge>
          <Badge variant="outline">{ch.participationMode}</Badge>
          {ch.blindEvaluation && (
            <Badge variant="accent" className="gap-1">
              <EyeOff className="h-3 w-3" /> Blind Evaluation
            </Badge>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">{ch.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[var(--text-muted)]">
              <span>Sponsored by</span>
              {ch.publisher?.organizationSlug ? (
                <Link
                  to={`/organizations/${ch.publisher.organizationSlug}`}
                  className="font-semibold text-[var(--text)] hover:text-[var(--accent)]"
                >
                  {ch.publisher.organizationName || ch.publisher.creatorDisplayName || 'Publisher'}
                </Link>
              ) : (
                <span className="font-semibold text-[var(--text)]">
                  {ch.publisher?.organizationName ||
                    ch.publisher?.creatorDisplayName ||
                    'Independent Publisher'}
                </span>
              )}
              {ch.publisher?.verificationStatus === 'VERIFIED' && (
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Verified Organization
                </Badge>
              )}
            </div>
            <p className="mt-3 text-base text-[var(--text-muted)]">{ch.summary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {ch.myApplicationStatus && (
              <Button variant="secondary" asChild>
                <Link to="/applications">
                  Application: {ch.myApplicationStatus.replaceAll('_', ' ')}
                </Link>
              </Button>
            )}

            {canApply &&
              (isAuthenticated ? (
                <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
                  <DialogTrigger asChild>
                    <Button size="lg">
                      <Send className="h-4 w-4" /> Apply to Challenge
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Apply to {ch.title}</DialogTitle>
                      <DialogDescription>
                        Explain your approach, relevant skills, and weekly availability. No
                        placeholder claims—concrete plans improve team matching.
                      </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit(onApply)} className="mt-4 space-y-4">
                      <div>
                        <Label htmlFor="app-motivation">Motivation &amp; Problem Fit *</Label>
                        <Textarea
                          id="app-motivation"
                          rows={3}
                          className="mt-1"
                          {...register('motivation')}
                        />
                        {errors.motivation && (
                          <p className="mt-1 text-xs text-[var(--danger)]">
                            {errors.motivation.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="app-contrib">Proposed Contribution *</Label>
                        <Textarea
                          id="app-contrib"
                          rows={3}
                          className="mt-1"
                          {...register('proposedContribution')}
                        />
                        {errors.proposedContribution && (
                          <p className="mt-1 text-xs text-[var(--danger)]">
                            {errors.proposedContribution.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="app-exp">Relevant Experience</Label>
                        <Textarea
                          id="app-exp"
                          rows={2}
                          className="mt-1"
                          {...register('relevantExperience')}
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <Label htmlFor="app-avail">Weekly Availability *</Label>
                          <Input
                            id="app-avail"
                            className="mt-1"
                            placeholder="e.g. 15 hrs/wk"
                            {...register('availabilityNote')}
                          />
                          {errors.availabilityNote && (
                            <p className="mt-1 text-xs text-[var(--danger)]">
                              {errors.availabilityNote.message}
                            </p>
                          )}
                        </div>
                        <div>
                          <Label htmlFor="app-links">Portfolio URLs (one per line)</Label>
                          <Textarea
                            id="app-links"
                            rows={2}
                            className="mt-1"
                            placeholder="https://github.com/..."
                            {...register('portfolioLinksText')}
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                          {isSubmitting ? 'Submitting…' : 'Submit Application'}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              ) : (
                <Button
                  size="lg"
                  onClick={() => navigate(`/login?redirect=/challenges/${ch.slug}`)}
                >
                  Sign in to Apply
                </Button>
              ))}

            {ch.canManage && (
              <>
                <Button variant="outline" asChild>
                  <Link
                    to={`/org/${ch.publisher?.organizationSlug}/challenges/${ch.id}/applications`}
                  >
                    Review Applications
                  </Link>
                </Button>
                <Button asChild>
                  <Link to={`/org/${ch.publisher?.organizationSlug}/challenges/${ch.id}/edit`}>
                    Manage Challenge
                  </Link>
                </Button>
              </>
            )}

            {isAuthenticated && (
              <Dialog open={reportOpen} onOpenChange={setReportOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Report challenge"
                    title="Report challenge"
                  >
                    <Flag className="h-4 w-4 text-[var(--text-muted)]" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Report Challenge</DialogTitle>
                    <DialogDescription>
                      Submitted reports are strictly confidential and reviewed by platform
                      moderators.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="mt-4 space-y-4">
                    <div>
                      <Label htmlFor="rep-reason">Reason</Label>
                      <Input
                        id="rep-reason"
                        className="mt-1"
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="rep-details">Details</Label>
                      <Textarea
                        id="rep-details"
                        rows={3}
                        className="mt-1"
                        value={reportDetails}
                        onChange={(e) => setReportDetails(e.target.value)}
                        placeholder="Describe specific safety, spam, or misleading concern…"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setReportOpen(false)}>
                        Cancel
                      </Button>
                      <Button
                        variant="destructive"
                        disabled={reportDetails.trim().length < 5 || reportMutation.isPending}
                        onClick={() => reportMutation.mutate()}
                      >
                        {reportMutation.isPending ? 'Submitting…' : 'Submit Report'}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>
      </div>

      {ch.moderationNote && (
        <InlineAlert tone="warning" title="Moderation Notice" description={ch.moderationNote} />
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Problem &amp; Execution Brief</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 text-sm leading-relaxed">
              <div>
                <h3 className="font-semibold text-[var(--text)]">Problem Statement</h3>
                <p className="mt-1.5 whitespace-pre-line text-[var(--text-muted)]">
                  {ch.problemStatement}
                </p>
              </div>
              {ch.backgroundContext && (
                <div>
                  <h3 className="font-semibold text-[var(--text)]">Background Context</h3>
                  <p className="mt-1.5 whitespace-pre-line text-[var(--text-muted)]">
                    {ch.backgroundContext}
                  </p>
                </div>
              )}
              <div>
                <h3 className="font-semibold text-[var(--text)]">Desired Outcome</h3>
                <p className="mt-1.5 whitespace-pre-line text-[var(--text-muted)]">
                  {ch.desiredOutcome}
                </p>
              </div>
              {ch.constraintsText && (
                <div>
                  <h3 className="font-semibold text-[var(--text)]">
                    Technical &amp; Operational Constraints
                  </h3>
                  <p className="mt-1.5 whitespace-pre-line text-[var(--text-muted)]">
                    {ch.constraintsText}
                  </p>
                </div>
              )}
              <div>
                <h3 className="font-semibold text-[var(--text)]">Expected Deliverables</h3>
                <p className="mt-1.5 whitespace-pre-line text-[var(--text-muted)]">
                  {ch.expectedDeliverables}
                </p>
              </div>
              {ch.eligibilityRequirements && (
                <div>
                  <h3 className="font-semibold text-[var(--text)]">
                    Eligibility &amp; Participation
                  </h3>
                  <p className="mt-1.5 whitespace-pre-line text-[var(--text-muted)]">
                    {ch.eligibilityRequirements}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[var(--accent)]" /> Evaluation Rubric (100%
                Weighted)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {ch.evaluationCriteria?.map((crit) => (
                <div
                  key={crit.id}
                  className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-sm text-[var(--text)]">{crit.name}</h3>
                    <div className="flex items-center gap-2 text-xs">
                      <Badge variant="accent">{crit.weightPercent}% weight</Badge>
                      <Badge variant="outline">Max {crit.maxScore} pts</Badge>
                    </div>
                  </div>
                  {crit.description && (
                    <p className="mt-1 text-xs text-[var(--text-muted)]">{crit.description}</p>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {ch.canManage && recommendedBuildersQuery.data?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Deterministic Builder Matches</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {recommendedBuildersQuery.data.map((b) => (
                  <div
                    key={b.userId}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3"
                  >
                    <div>
                      <Link
                        to={`/builders/${b.username}`}
                        className="font-semibold text-sm text-[var(--text)] hover:text-[var(--accent)]"
                      >
                        {b.displayName}
                      </Link>
                      {b.headline && (
                        <p className="text-xs text-[var(--text-muted)]">{b.headline}</p>
                      )}
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        Reasons: {b.reasons?.join(' · ')}
                      </p>
                    </div>
                    <Badge variant="accent">{b.matchScore}% match</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Key Parameters</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)] inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4" /> Max Team Size
                </span>
                <strong className="text-[var(--text)]">{ch.maxTeamSize}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)] inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" /> Applications Close
                </span>
                <strong className="text-[var(--text)]">{formatDate(ch.applicationClosesAt)}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)] inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" /> Deliverables Due
                </span>
                <strong className="text-[var(--text)]">{formatDate(ch.dueAt)}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Resubmission</span>
                <strong className="text-[var(--text)]">
                  {ch.allowResubmission ? 'Allowed' : 'Single submission'}
                </strong>
              </div>

              {(ch.rewardDescription || reward) && (
                <div className="border-t border-[var(--border)] pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Informational Grant / Recognition
                  </p>
                  <p className="mt-1 font-semibold text-[var(--text)]">
                    {ch.rewardDescription} {reward ? `(${reward})` : ''}
                  </p>
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                    {ch.rewardTerms || PLATFORM_DEFAULTS.paymentDisclaimer}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Required Skills &amp; Tags</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {ch.requiredSkills?.map((s) => (
                  <Badge key={s.slug} variant={s.importance === 'REQUIRED' ? 'accent' : 'outline'}>
                    {s.name} ({s.importance?.toLowerCase()})
                  </Badge>
                ))}
              </div>
              {ch.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-3">
                  {ch.tags.map((t) => (
                    <Badge key={t} variant="default">
                      #{t}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
