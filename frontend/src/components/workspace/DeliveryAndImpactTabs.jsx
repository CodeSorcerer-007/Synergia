import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ExternalLink,
  GitBranch,
  PackageCheck,
  RotateCcw,
  Scale,
  Shield,
  Sparkles,
} from 'lucide-react';
import { api } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { Checkbox, FormField, Input, SelectNative, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ProgressBar,
  VerificationBadge,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/overlay';
import { EmptyState, InlineAlert, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { formatDateTime, humanizeToken } from '@/lib/formatters';

export function DeliverablesTab({ workspace }) {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [itemType, setItemType] = useState('PROTOTYPE');
  const [itemTitle, setItemTitle] = useState('Primary Deliverable Package');
  const [extensionRequested, setExtensionRequested] = useState(false);
  const [extensionReason, setExtensionReason] = useState('');

  const submissionsQuery = useQuery({
    queryKey: ['workspace-submissions', workspace.id],
    queryFn: () => api.get(`/workspaces/${workspace.id}/submissions`),
  });

  const submitMutation = useMutation({
    mutationFn: (payload) => api.post(`/workspaces/${workspace.id}/submissions`, payload),
    onSuccess: () => {
      setTitle('');
      setSummary('');
      setDemoUrl('');
      setRepoUrl('');
      setExtensionRequested(false);
      setExtensionReason('');
      notify({
        title: 'Deliverable version submitted',
        description: 'Reviewers and challenge managers can now inspect and evaluate this package.',
        tone: 'success',
      });
      queryClient.invalidateQueries({ queryKey: ['workspace-submissions', workspace.id] });
    },
    onError: (err) => {
      notify({ title: 'Submission failed', description: err.message, tone: 'danger' });
    },
  });

  if (submissionsQuery.isLoading) return <PageSkeleton rows={2} />;
  const submissions = submissionsQuery.data || [];

  return (
    <div className="space-y-6">
      {workspace.canSubmitDeliverables ? (
        <Card>
          <CardHeader>
            <CardTitle>Submit Versioned Deliverable Package</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim() || !summary.trim()) return;
                submitMutation.mutate({
                  title: title.trim(),
                  summary: summary.trim(),
                  demoUrl: demoUrl.trim() || null,
                  repoUrl: repoUrl.trim() || null,
                  extensionRequested,
                  extensionReason: extensionRequested ? extensionReason.trim() || null : null,
                  items: [
                    {
                      itemType,
                      title: itemTitle.trim() || title.trim(),
                      description: summary.trim(),
                      externalUrl: demoUrl.trim() || repoUrl.trim() || null,
                      attachmentId: null,
                    },
                  ],
                });
              }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Submission Title" htmlFor="sub-title" required>
                  <Input
                    id="sub-title"
                    required
                    minLength={3}
                    placeholder="Release v1"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </FormField>

                <div className="grid gap-3 grid-cols-2">
                  <FormField label="Primary Artifact Type" htmlFor="sub-item-type">
                    <SelectNative
                      id="sub-item-type"
                      value={itemType}
                      onChange={(e) => setItemType(e.target.value)}
                    >
                      <option value="PROTOTYPE">Prototype</option>
                      <option value="REPOSITORY">Repository</option>
                      <option value="DOCUMENT">Documentation</option>
                      <option value="REPORT">Benchmark Report</option>
                      <option value="DEMO">Live Demo</option>
                      <option value="DATASET">Dataset</option>
                    </SelectNative>
                  </FormField>
                  <FormField label="Artifact Label" htmlFor="sub-item-title">
                    <Input
                      id="sub-item-title"
                      value={itemTitle}
                      onChange={(e) => setItemTitle(e.target.value)}
                    />
                  </FormField>
                </div>
              </div>

              <FormField label="Release Summary" htmlFor="sub-summary" required>
                <Textarea
                  id="sub-summary"
                  required
                  minLength={10}
                  placeholder="Summarize implemented scope, validation evidence, and known constraints..."
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Live Demo URL (optional)" htmlFor="sub-demo-url">
                  <Input
                    id="sub-demo-url"
                    type="url"
                    placeholder="https://demo.example.org"
                    value={demoUrl}
                    onChange={(e) => setDemoUrl(e.target.value)}
                  />
                </FormField>
                <FormField label="Repository URL (optional)" htmlFor="sub-repo-url">
                  <Input
                    id="sub-repo-url"
                    type="url"
                    placeholder="https://github.com/org/repo"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                  />
                </FormField>
              </div>

              <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3">
                <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
                  <Checkbox
                    checked={extensionRequested}
                    onChange={(e) => setExtensionRequested(e.target.checked)}
                  />
                  <span>Request deadline extension accommodation</span>
                </label>
                {extensionRequested ? (
                  <Input
                    placeholder="Explain extension justification..."
                    aria-label="Extension reason"
                    value={extensionReason}
                    onChange={(e) => setExtensionReason(e.target.value)}
                  />
                ) : null}
              </div>

              <div className="flex justify-end">
                <Button type="submit" loading={submitMutation.isPending}>
                  <PackageCheck className="h-4 w-4" aria-hidden="true" />
                  Submit Deliverable Version
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Submission History</h2>
        {submissions.length === 0 ? (
          <EmptyState
            icon={<PackageCheck className="h-5 w-5" aria-hidden="true" />}
            title="No deliverable versions submitted yet"
            description="When the team publishes Release v1 above, its version history, artifacts, and final outcomes appear here."
          />
        ) : (
          <div className="space-y-4">
            {submissions.map((sub) => (
              <Card key={sub.id} className="p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="accent" className="tnum">
                        Version {sub.versionNumber}
                      </Badge>
                      <Badge variant={statusToBadgeVariant(sub.status)}>
                        {humanizeToken(sub.status)}
                      </Badge>
                      {sub.finalOutcome ? (
                        <Badge variant={statusToBadgeVariant(sub.finalOutcome)}>
                          Outcome: {humanizeToken(sub.finalOutcome)}
                        </Badge>
                      ) : null}
                      {sub.averageScore != null ? (
                        <Badge variant="outline" className="font-mono tnum">
                          Avg {sub.averageScore}/100
                        </Badge>
                      ) : null}
                    </div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      {sub.title}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Submitted by {sub.submittedByDisplayName} on {formatDateTime(sub.submittedAt)}
                    </p>
                  </div>
                </div>

                <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                  {sub.summary}
                </p>

                {/* Demo, Repo & Artifact Items */}
                {sub.demoUrl || sub.repoUrl || sub.items?.length > 0 ? (
                  <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3.5 text-xs">
                    <div className="flex flex-wrap gap-4">
                      {sub.demoUrl ? (
                        <a
                          href={sub.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Live Demo</span>
                        </a>
                      ) : null}
                      {sub.repoUrl ? (
                        <a
                          href={sub.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                        >
                          <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Repository</span>
                        </a>
                      ) : null}
                    </div>

                    {sub.items?.length ? (
                      <div className="grid gap-2 sm:grid-cols-2 pt-1">
                        {sub.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                          >
                            <div className="min-w-0">
                              <span className="font-mono text-[10px] text-[var(--text-muted)] mr-1.5">
                                {item.itemType}
                              </span>
                              <span className="font-medium text-[var(--text-primary)] truncate">
                                {item.title}
                              </span>
                            </div>
                            {item.externalUrl ? (
                              <a
                                href={item.externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[var(--accent)] hover:underline shrink-0"
                              >
                                Open
                              </a>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {sub.finalDecisionNote ? (
                  <InlineAlert
                    tone={sub.finalOutcome === 'ACCEPTED' ? 'success' : 'warning'}
                    title={`Final Decision Note (${humanizeToken(sub.finalOutcome || 'Reviewed')})`}
                    description={sub.finalDecisionNote}
                  />
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function EvaluationTab({ workspace, challenge }) {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [evalIdentifier, setEvalIdentifier] = useState('');
  const [scores, setScores] = useState({});
  const [feedback, setFeedback] = useState('');
  const [recommendation, setRecommendation] = useState('ACCEPT');
  const [releaseFeedback, setReleaseFeedback] = useState(true);
  const [finalOutcome, setFinalOutcome] = useState('ACCEPTED');
  const [finalNote, setFinalNote] = useState(
    'Verified against rubric threshold with documented deliverables.'
  );
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [revisionReason, setRevisionReason] = useState('');

  const submissionsQuery = useQuery({
    queryKey: ['workspace-submissions', workspace.id],
    queryFn: () => api.get(`/workspaces/${workspace.id}/submissions`),
  });

  const evaluatorsQuery = useQuery({
    queryKey: ['challenge-evaluators', workspace.challengeId],
    queryFn: () => api.get(`/challenges/${workspace.challengeId}/evaluators`),
    enabled: workspace.isOrgManager,
  });

  const criteria = useMemo(() => challenge?.evaluationCriteria || [], [challenge]);

  useEffect(() => {
    if (criteria.length > 0 && Object.keys(scores).length === 0) {
      const init = {};
      criteria.forEach((c) => {
        init[c.id] = { score: c.maxScore, comment: '' };
      });
      setScores(init);
    }
  }, [criteria, scores]);

  const assignEvaluatorMutation = useMutation({
    mutationFn: (payload) => api.post(`/challenges/${workspace.challengeId}/evaluators`, payload),
    onSuccess: () => {
      setEvalIdentifier('');
      notify({ title: 'Evaluator assigned', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['challenge-evaluators', workspace.challengeId] });
    },
    onError: (err) => {
      notify({ title: 'Assignment failed', description: err.message, tone: 'danger' });
    },
  });

  const evaluateMutation = useMutation({
    mutationFn: ({ submissionId, payload }) =>
      api.post(`/submissions/${submissionId}/evaluate`, payload),
    onSuccess: () => {
      setFeedback('');
      notify({ title: 'Evaluation recorded', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['workspace-submissions', workspace.id] });
    },
    onError: (err) => {
      notify({ title: 'Evaluation failed', description: err.message, tone: 'danger' });
    },
  });

  const finalizeMutation = useMutation({
    mutationFn: ({ submissionId, payload }) =>
      api.post(`/submissions/${submissionId}/finalize`, payload),
    onSuccess: () => {
      notify({ title: 'Submission finalized', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['workspace-submissions', workspace.id] });
      queryClient.invalidateQueries({ queryKey: ['workspace', workspace.id] });
    },
    onError: (err) => {
      notify({ title: 'Finalization failed', description: err.message, tone: 'danger' });
    },
  });

  const revisionMutation = useMutation({
    mutationFn: ({ submissionId, reason }) =>
      api.post(`/submissions/${submissionId}/request-revision`, { reason }),
    onSuccess: () => {
      setRevisionOpen(false);
      setRevisionReason('');
      notify({ title: 'Revision requested', tone: 'info' });
      queryClient.invalidateQueries({ queryKey: ['workspace-submissions', workspace.id] });
    },
    onError: (err) => {
      notify({ title: 'Revision request failed', description: err.message, tone: 'danger' });
    },
  });

  if (submissionsQuery.isLoading) return <PageSkeleton rows={2} />;
  const submissions = submissionsQuery.data || [];
  const latestSubmission = submissions[0];
  const evaluators = evaluatorsQuery.data || [];

  const liveWeightedScore = criteria.reduce((acc, c) => {
    const entry = scores[c.id]?.score ?? c.maxScore;
    const ratio =
      c.maxScore > 0 ? Math.min(c.maxScore, Math.max(0, Number(entry))) / c.maxScore : 0;
    return acc + ratio * c.weightPercent;
  }, 0);

  return (
    <div className="space-y-6">
      {workspace.team === null ? (
        <InlineAlert
          tone="info"
          title="Blind Review Isolation Active"
          description="Team member names and contributor identities are hidden while you evaluate deliverable evidence."
        />
      ) : null}

      {/* Evaluator Assignment (Organization Managers) */}
      {workspace.isOrgManager ? (
        <Card>
          <CardHeader>
            <CardTitle>Assigned Challenge Evaluators</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                if (!evalIdentifier.trim()) return;
                assignEvaluatorMutation.mutate({
                  identifier: evalIdentifier.trim(),
                  workspaceId: workspace.id,
                });
              }}
            >
              <Input
                value={evalIdentifier}
                onChange={(e) => setEvalIdentifier(e.target.value)}
                placeholder="Evaluator email or username"
                aria-label="Evaluator email or username"
              />
              <Button type="submit" loading={assignEvaluatorMutation.isPending}>
                Assign Evaluator
              </Button>
            </form>

            {evaluators.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {evaluators.map((ev) => (
                  <Badge key={ev.id} variant="outline">
                    {ev.evaluatorDisplayName} (@{ev.evaluatorUsername})
                  </Badge>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {!latestSubmission ? (
        <EmptyState
          icon={<Scale className="h-5 w-5" aria-hidden="true" />}
          title="No deliverables submitted for evaluation yet"
          description="Evaluators can score criteria once a team publishes Version 1 in Deliverables."
        />
      ) : (
        <div className="space-y-6">
          {/* Evaluator Scoring Studio */}
          {(workspace.isEvaluator || workspace.isOrgManager) &&
          latestSubmission.status !== 'FINALIZED' ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>
                    Score Version {latestSubmission.versionNumber}: {latestSubmission.title}
                  </CardTitle>
                </div>
                <div className="text-right">
                  <span className="text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)] block">
                    Live Weighted Score
                  </span>
                  <span className="font-mono text-lg font-semibold text-[var(--accent)] tnum">
                    {liveWeightedScore.toFixed(1)} / 100
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!feedback.trim()) return;
                    const payloadScores = criteria.map((c) => ({
                      criterionId: c.id,
                      score: Number(scores[c.id]?.score ?? c.maxScore),
                      comment: scores[c.id]?.comment || '',
                    }));
                    evaluateMutation.mutate({
                      submissionId: latestSubmission.id,
                      payload: {
                        scores: payloadScores,
                        feedback: feedback.trim(),
                        recommendation,
                        releaseFeedbackToTeam: releaseFeedback,
                      },
                    });
                  }}
                >
                  <div className="divide-y divide-[var(--border-hairline)] rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 px-4">
                    {criteria.map((c) => {
                      const val = Number(scores[c.id]?.score ?? c.maxScore);
                      return (
                        <div key={c.id} className="py-3.5 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-[var(--text-primary)]">
                                {c.name}
                              </p>
                              {c.description ? (
                                <p className="text-xs text-[var(--text-muted)]">{c.description}</p>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs text-[var(--text-muted)]">
                                {c.weightPercent}%
                              </span>
                              <Input
                                type="number"
                                min={0}
                                max={c.maxScore}
                                aria-label={`Score for ${c.name}`}
                                value={val}
                                onChange={(e) =>
                                  setScores((prev) => ({
                                    ...prev,
                                    [c.id]: {
                                      ...(prev[c.id] || {}),
                                      score: Number(e.target.value),
                                    },
                                  }))
                                }
                                className="w-20 font-mono text-center tnum"
                              />
                              <span className="font-mono text-xs text-[var(--text-muted)]">
                                / {c.maxScore}
                              </span>
                            </div>
                          </div>
                          <Input
                            placeholder="Optional criterion note..."
                            value={scores[c.id]?.comment || ''}
                            onChange={(e) =>
                              setScores((prev) => ({
                                ...prev,
                                [c.id]: {
                                  ...(prev[c.id] || {}),
                                  comment: e.target.value,
                                },
                              }))
                            }
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Recommendation" htmlFor="eval-rec">
                      <SelectNative
                        id="eval-rec"
                        value={recommendation}
                        onChange={(e) => setRecommendation(e.target.value)}
                      >
                        <option value="ACCEPT">Accept</option>
                        <option value="ACCEPT_WITH_CONDITIONS">Accept with Conditions</option>
                        <option value="REQUEST_REVISION">Request Revision</option>
                        <option value="REJECT">Reject</option>
                      </SelectNative>
                    </FormField>

                    <div className="flex items-end pb-1.5">
                      <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
                        <Checkbox
                          checked={releaseFeedback}
                          onChange={(e) => setReleaseFeedback(e.target.checked)}
                        />
                        <span>Release written feedback to team immediately</span>
                      </label>
                    </div>
                  </div>

                  <FormField label="Overall Evaluation Feedback" htmlFor="eval-feedback" required>
                    <Textarea
                      id="eval-feedback"
                      required
                      minLength={10}
                      placeholder="Summarize engineering strengths, rubric gaps, and actionable next steps..."
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                    />
                  </FormField>

                  <div className="flex flex-wrap justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setRevisionOpen(true)}>
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Request Revision
                    </Button>
                    <Button type="submit" loading={evaluateMutation.isPending}>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Submit Rubric Score
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          {/* Organization Finalization Box */}
          {workspace.isOrgManager && latestSubmission.status !== 'FINALIZED' ? (
            <Card className="border-[var(--accent-border)]">
              <CardHeader>
                <CardTitle>Organization Final Decision</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Final Outcome" htmlFor="finalize-outcome">
                    <SelectNative
                      id="finalize-outcome"
                      value={finalOutcome}
                      onChange={(e) => setFinalOutcome(e.target.value)}
                    >
                      <option value="ACCEPTED">Accepted (Ready to Graduate)</option>
                      <option value="ACCEPTED_WITH_CONDITIONS">Accepted with Conditions</option>
                      <option value="NEEDS_REVISION">Needs Revision</option>
                      <option value="NOT_ACCEPTED">Not Accepted</option>
                    </SelectNative>
                  </FormField>
                  <FormField label="Decision Summary" htmlFor="finalize-note">
                    <Input
                      id="finalize-note"
                      value={finalNote}
                      onChange={(e) => setFinalNote(e.target.value)}
                    />
                  </FormField>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="button"
                    loading={finalizeMutation.isPending}
                    onClick={() =>
                      finalizeMutation.mutate({
                        submissionId: latestSubmission.id,
                        payload: {
                          outcome: finalOutcome,
                          decisionNote: finalNote,
                          releaseAllFeedback: true,
                        },
                      })
                    }
                  >
                    <Shield className="h-4 w-4" aria-hidden="true" />
                    Finalize Submission Outcome
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* Recorded Evaluations List (with per-criterion breakdown!) */}
          <section className="space-y-3">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Recorded Evaluations ({latestSubmission.evaluations?.length || 0})
            </h3>
            {(latestSubmission.evaluations || []).length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No rubric scores released for Version {latestSubmission.versionNumber} yet.
              </p>
            ) : (
              <div className="space-y-3">
                {latestSubmission.evaluations.map((ev) => (
                  <Card key={ev.id} className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {ev.evaluatorDisplayName || 'Assigned Evaluator'}
                        </span>
                        <Badge variant={statusToBadgeVariant(ev.recommendation)}>
                          {humanizeToken(ev.recommendation)}
                        </Badge>
                      </div>
                      <span className="font-mono text-sm font-semibold text-[var(--accent)] tnum">
                        {ev.weightedScore} / 100
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {ev.feedback}
                    </p>

                    {ev.scores?.length ? (
                      <div className="grid gap-2 border-t border-[var(--border-hairline)] pt-3 sm:grid-cols-2">
                        {ev.scores.map((cs) => (
                          <div
                            key={cs.criterionId}
                            className="rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-2.5 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-[var(--text-primary)]">
                                {cs.criterionName}
                              </span>
                              <span className="font-mono text-[var(--text-secondary)] tnum">
                                {cs.score}/{cs.maxScore} ({cs.weightPercent}%)
                              </span>
                            </div>
                            <ProgressBar
                              value={cs.score}
                              max={cs.maxScore}
                              label={cs.criterionName}
                            />
                            {cs.comment ? (
                              <p className="text-[11px] text-[var(--text-muted)]">{cs.comment}</p>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <Dialog open={revisionOpen} onOpenChange={setRevisionOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Request Deliverable Revision</DialogTitle>
            <DialogDescription>
              Ask the team to address specific gaps and publish Version{' '}
              {(latestSubmission?.versionNumber || 1) + 1}.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!latestSubmission || revisionReason.trim().length < 5) return;
              revisionMutation.mutate({
                submissionId: latestSubmission.id,
                reason: revisionReason.trim(),
              });
            }}
          >
            <FormField label="Revision Guidance" htmlFor="revision-reason" required>
              <Textarea
                id="revision-reason"
                required
                minLength={5}
                value={revisionReason}
                onChange={(e) => setRevisionReason(e.target.value)}
                placeholder="Specify failing rubric criteria or missing documentation..."
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRevisionOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={revisionMutation.isPending}>
                Send Revision Request
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ImpactTab({ workspace }) {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [solTitle, setSolTitle] = useState('');
  const [outcomeSummary, setOutcomeSummary] = useState('');
  const [validationNotes, setValidationNotes] = useState('');
  const [demoUrl, setDemoUrl] = useState('');

  const [metricName, setMetricName] = useState('');
  const [metricValue, setMetricValue] = useState('');
  const [unit, setUnit] = useState('');
  const [measurementMethod, setMeasurementMethod] = useState('');

  const solutionQuery = useQuery({
    queryKey: ['workspace-solution', workspace.id],
    queryFn: async () => {
      try {
        return await api.get(`/workspaces/${workspace.id}/solution`);
      } catch (err) {
        if (err.status === 404) return null;
        throw err;
      }
    },
  });

  const publishMutation = useMutation({
    mutationFn: (payload) => api.post(`/workspaces/${workspace.id}/complete-solution`, payload),
    onSuccess: () => {
      notify({ title: 'Solution graduated to registry', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['workspace-solution', workspace.id] });
      queryClient.invalidateQueries({ queryKey: ['workspace', workspace.id] });
    },
    onError: (err) => {
      notify({ title: 'Publication failed', description: err.message, tone: 'danger' });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (sol) =>
      api.post(`/solutions/${sol.id}/confirm`, {
        verificationStatus: 'PUBLISHER_CONFIRMED',
        confirmedMetricIds: (sol.impactMetrics || []).map((m) => m.id),
      }),
    onSuccess: () => {
      notify({ title: 'Solution confirmed by publisher', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['workspace-solution', workspace.id] });
    },
    onError: (err) => {
      notify({ title: 'Confirmation failed', description: err.message, tone: 'danger' });
    },
  });

  const addMetricMutation = useMutation({
    mutationFn: ({ solutionId, payload }) => api.post(`/solutions/${solutionId}/metrics`, payload),
    onSuccess: () => {
      setMetricName('');
      setMetricValue('');
      setUnit('');
      setMeasurementMethod('');
      notify({ title: 'Impact metric attached', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['workspace-solution', workspace.id] });
    },
    onError: (err) => {
      notify({ title: 'Metric failed', description: err.message, tone: 'danger' });
    },
  });

  if (solutionQuery.isLoading) return <PageSkeleton rows={2} />;
  const sol = solutionQuery.data;

  if (!sol) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Graduate Deliverable to Public Impact Registry</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!solTitle.trim() || !outcomeSummary.trim()) return;
              publishMutation.mutate({
                title: solTitle.trim(),
                outcomeSummary: outcomeSummary.trim(),
                validationNotes: validationNotes.trim() || null,
                demoUrl: demoUrl.trim() || null,
                visibility: 'PUBLIC',
                impactMetrics: [],
              });
            }}
          >
            <FormField label="Case Study Title" htmlFor="sol-title" required>
              <Input
                id="sol-title"
                required
                minLength={4}
                placeholder="Verified Case Study Title"
                value={solTitle}
                onChange={(e) => setSolTitle(e.target.value)}
              />
            </FormField>
            <FormField label="Outcome Summary" htmlFor="sol-outcome" required>
              <Textarea
                id="sol-outcome"
                required
                minLength={20}
                placeholder="Describe measurable solution outcomes, field tests, and operational readiness..."
                value={outcomeSummary}
                onChange={(e) => setOutcomeSummary(e.target.value)}
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Validation Notes (optional)" htmlFor="sol-val">
                <Input
                  id="sol-val"
                  value={validationNotes}
                  onChange={(e) => setValidationNotes(e.target.value)}
                  placeholder="Testing environment and methodology"
                />
              </FormField>
              <FormField label="Demo URL (optional)" htmlFor="sol-demo">
                <Input
                  id="sol-demo"
                  type="url"
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  placeholder="https://..."
                />
              </FormField>
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={publishMutation.isPending}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Publish Solution
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusToBadgeVariant(sol.verificationStatus)}>
                {sol.verificationStatus}
              </Badge>
              <VerificationBadge status={sol.verificationStatus} />
            </div>
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">{sol.title}</h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to={`/solutions/${sol.slug}`}>View Public Case Study</Link>
            </Button>
            {sol.canPublisherConfirm && sol.verificationStatus !== 'PUBLISHER_CONFIRMED' ? (
              <Button
                type="button"
                size="sm"
                loading={confirmMutation.isPending}
                onClick={() => confirmMutation.mutate(sol)}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Confirm Solution
              </Button>
            ) : null}
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{sol.outcomeSummary}</p>

        {sol.impactMetrics?.length ? (
          <div className="grid gap-3 sm:grid-cols-2 border-t border-[var(--border-hairline)] pt-4">
            {sol.impactMetrics.map((m) => (
              <div
                key={m.id}
                className="rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">{m.metricName}</span>
                  <VerificationBadge status={m.verificationStatus} showIcon={false} />
                </div>
                <p className="font-mono text-base font-semibold text-[var(--accent)] tnum">
                  {m.metricValue} {m.unit}
                </p>
                <p className="text-[var(--text-muted)]">{m.measurementMethod}</p>
              </div>
            ))}
          </div>
        ) : null}
      </Card>

      {workspace.canWriteCollaboration ? (
        <Card>
          <CardHeader>
            <CardTitle>Attach Measurable Impact Metric</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  !metricName.trim() ||
                  !metricValue.trim() ||
                  !unit.trim() ||
                  !measurementMethod.trim()
                ) {
                  return;
                }
                addMetricMutation.mutate({
                  solutionId: sol.id,
                  payload: {
                    metricName: metricName.trim(),
                    metricValue: metricValue.trim(),
                    unit: unit.trim(),
                    measurementMethod: measurementMethod.trim(),
                  },
                });
              }}
            >
              <FormField label="Metric Name" htmlFor="imp-m-name" required>
                <Input
                  id="imp-m-name"
                  required
                  value={metricName}
                  onChange={(e) => setMetricName(e.target.value)}
                  placeholder="e.g. Offline Sync Reliability"
                />
              </FormField>
              <div className="grid grid-cols-2 gap-2">
                <FormField label="Value" htmlFor="imp-m-val" required>
                  <Input
                    id="imp-m-val"
                    required
                    value={metricValue}
                    onChange={(e) => setMetricValue(e.target.value)}
                    placeholder="99.8"
                  />
                </FormField>
                <FormField label="Unit" htmlFor="imp-m-unit" required>
                  <Input
                    id="imp-m-unit"
                    required
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="%"
                  />
                </FormField>
              </div>
              <div className="sm:col-span-2">
                <FormField label="Measurement Method" htmlFor="imp-m-method" required>
                  <Input
                    id="imp-m-method"
                    required
                    minLength={5}
                    value={measurementMethod}
                    onChange={(e) => setMeasurementMethod(e.target.value)}
                    placeholder="Bench suite across 500 simulated blackout sync cycles"
                  />
                </FormField>
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <Button type="submit" size="sm" loading={addMetricMutation.isPending}>
                  Add Metric
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
