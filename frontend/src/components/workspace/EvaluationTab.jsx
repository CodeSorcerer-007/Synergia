import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, RotateCcw, Scale, Shield } from 'lucide-react';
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
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import {
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/overlay';
import {
  EmptyState,
  ErrorState,
  InlineAlert,
  PageSkeleton,
  useToast,
} from '@/components/feedback/Feedback';
import { humanizeToken } from '@/lib/formatters';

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
  const [finalizeConfirmOpen, setFinalizeConfirmOpen] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState(null);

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
      setFinalizeConfirmOpen(false);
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
  if (submissionsQuery.isError) {
    return (
      <ErrorState
        title="Could not load submissions for evaluation"
        message={submissionsQuery.error?.message}
        onRetry={() => submissionsQuery.refetch()}
      />
    );
  }
  const submissions = submissionsQuery.data || [];
  const latestSubmission =
    (selectedVersion != null
      ? submissions.find((s) => s.versionNumber === selectedVersion)
      : null) || submissions[0];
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
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Rate each goal on its own scale. The total score calculates automatically.
                  </p>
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
                            aria-label={`Criterion note for ${c.name}`}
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
                    onClick={() => setFinalizeConfirmOpen(true)}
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Recorded Evaluations ({latestSubmission.evaluations?.length || 0})
              </h2>
              {submissions.length > 1 ? (
                <SelectNative
                  aria-label="Select submission version to inspect"
                  value={String(latestSubmission.versionNumber)}
                  onChange={(e) => setSelectedVersion(Number(e.target.value))}
                  className="h-8 w-auto text-xs py-0 px-2.5"
                >
                  {submissions.map((sub) => (
                    <option key={sub.id} value={String(sub.versionNumber)}>
                      Version {sub.versionNumber} ({humanizeToken(sub.status)})
                    </option>
                  ))}
                </SelectNative>
              ) : null}
            </div>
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
      <ConfirmDialog
        open={finalizeConfirmOpen}
        onOpenChange={setFinalizeConfirmOpen}
        title={`Finalize Version ${latestSubmission?.versionNumber || ''} as ${humanizeToken(finalOutcome)}?`}
        description="Finalizing locks rubric scoring for this deliverable version and publishes the formal outcome to the team."
        confirmLabel="Confirm Finalization"
        variant={finalOutcome === 'NOT_ACCEPTED' ? 'danger' : 'primary'}
        loading={finalizeMutation.isPending}
        onConfirm={() => {
          if (!latestSubmission) return;
          finalizeMutation.mutate({
            submissionId: latestSubmission.id,
            payload: {
              outcome: finalOutcome,
              decisionNote: finalNote.trim() || 'Finalized by organization manager.',
              releaseAllFeedback: true,
            },
          });
        }}
      />
    </div>
  );
}
