import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, CheckCircle2, ClipboardCheck, PackageCheck, Plus } from 'lucide-react';
import { api } from '@/lib/api/client';
import { formatDate } from '@/lib/utils';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/overlay';
import { InlineAlert, useToast } from '@/components/feedback/Feedback';

export function DeliverablesTab({ workspaceId, canSubmit }) {
  const { toast } = useToast();
  const qc = useQueryClient();

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [itemTitle, setItemTitle] = useState('Working Prototype Package');
  const [itemType, setItemType] = useState('PROTOTYPE');
  const [itemUrl, setItemUrl] = useState('');

  const subsQuery = useQuery({
    queryKey: ['workspaces', workspaceId, 'submissions'],
    queryFn: () => api.get(`/workspaces/${workspaceId}/submissions`),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post(`/workspaces/${workspaceId}/submissions`, {
        title,
        summary,
        demoUrl: demoUrl || null,
        repoUrl: repoUrl || null,
        extensionRequested: false,
        items: [
          {
            itemType,
            title: itemTitle,
            description: summary,
            externalUrl: itemUrl || demoUrl || repoUrl || null,
          },
        ],
      }),
    onSuccess: (sub) => {
      toast({ title: `Deliverable v${sub.versionNumber} submitted`, variant: 'success' });
      setTitle('');
      setSummary('');
      setDemoUrl('');
      setRepoUrl('');
      setItemUrl('');
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId] });
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId, 'submissions'] });
    },
    onError: (err) =>
      toast({ title: 'Submission failed', description: err.message, variant: 'danger' }),
  });

  const subs = subsQuery.data ?? [];

  return (
    <div className="space-y-6">
      {canSubmit && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <PackageCheck className="h-4 w-4 text-[var(--accent)]" /> Submit Deliverable Package
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="sub-title">Submission Title *</Label>
                  <Input
                    id="sub-title"
                    className="mt-1"
                    placeholder="e.g. v1 Field Pilot Build"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Primary Artifact Type</Label>
                  <Select value={itemType} onValueChange={setItemType}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['PROTOTYPE', 'REPOSITORY', 'DOCUMENT', 'REPORT', 'DEMO', 'DATASET'].map(
                        (t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="sub-sum">Release Summary &amp; Verification Notes *</Label>
                <Textarea
                  id="sub-sum"
                  rows={3}
                  className="mt-1"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Describe what was built, tests passed, and limitations…"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <Label htmlFor="sub-demo">Demo URL</Label>
                  <Input
                    id="sub-demo"
                    className="mt-1"
                    placeholder="https://..."
                    value={demoUrl}
                    onChange={(e) => setDemoUrl(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="sub-repo">Repository URL</Label>
                  <Input
                    id="sub-repo"
                    className="mt-1"
                    placeholder="https://..."
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="sub-item">Artifact Label</Label>
                  <Input
                    id="sub-item"
                    className="mt-1"
                    value={itemTitle}
                    onChange={(e) => setItemTitle(e.target.value)}
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={
                  title.trim().length < 3 || summary.trim().length < 10 || createMutation.isPending
                }
              >
                {createMutation.isPending ? 'Submitting…' : 'Submit Deliverable Version'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Submission History ({subs.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!subs.length ? (
            <p className="text-sm text-[var(--text-muted)]">
              No deliverable versions submitted yet.
            </p>
          ) : (
            subs.map((s) => (
              <div
                key={s.id}
                className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="accent">Version {s.versionNumber}</Badge>
                    <Badge variant={statusToBadgeVariant(s.status)}>{s.status}</Badge>
                    {s.finalOutcome && (
                      <Badge variant={statusToBadgeVariant(s.finalOutcome)}>{s.finalOutcome}</Badge>
                    )}
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">
                    {formatDate(s.submittedAt, { includeTime: true })}
                  </span>
                </div>
                <h3 className="font-semibold text-[var(--text)]">{s.title}</h3>
                <p className="text-[var(--text-muted)]">{s.summary}</p>
                {s.finalDecisionNote && (
                  <p className="text-xs font-medium text-[var(--text)]">
                    Decision Note: {s.finalDecisionNote}
                  </p>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function EvaluationTab({ workspaceId, challengeId, isOrgManager, isEvaluator }) {
  const { toast } = useToast();
  const qc = useQueryClient();

  const [evalIdentifier, setEvalIdentifier] = useState('');
  const [scores, setScores] = useState({});
  const [feedback, setFeedback] = useState('');
  const [recommendation, setRecommendation] = useState('ACCEPT');
  const [revisionReason, setRevisionReason] = useState('');
  const [finalOutcome, setFinalOutcome] = useState('ACCEPTED');
  const [finalNote, setFinalNote] = useState(
    'Meets acceptance criteria and verified rubric rubric threshold.'
  );

  const challengeQuery = useQuery({
    queryKey: ['challenges', 'id', challengeId],
    queryFn: () => api.get(`/challenges/${challengeId}`),
    enabled: Boolean(challengeId),
  });

  const subsQuery = useQuery({
    queryKey: ['workspaces', workspaceId, 'submissions'],
    queryFn: () => api.get(`/workspaces/${workspaceId}/submissions`),
  });

  const evaluatorsQuery = useQuery({
    queryKey: ['challenges', challengeId, 'evaluators'],
    queryFn: () => api.get(`/challenges/${challengeId}/evaluators`),
    enabled: Boolean(challengeId && isOrgManager),
  });

  const criteria = useMemo(
    () => challengeQuery.data?.evaluationCriteria ?? [],
    [challengeQuery.data]
  );
  const subs = subsQuery.data ?? [];
  const latestSub = subs[0];

  useEffect(() => {
    if (criteria.length && Object.keys(scores).length === 0) {
      const init = {};
      criteria.forEach((c) => {
        init[c.id] = { score: c.maxScore, comment: 'Verified against challenge rubric.' };
      });
      setScores(init);
    }
  }, [criteria, scores]);

  const assignMutation = useMutation({
    mutationFn: () =>
      api.post(`/challenges/${challengeId}/evaluators`, {
        identifier: evalIdentifier.trim(),
        workspaceId,
      }),
    onSuccess: () => {
      toast({ title: 'Evaluator assigned', variant: 'success' });
      setEvalIdentifier('');
      qc.invalidateQueries({ queryKey: ['challenges', challengeId, 'evaluators'] });
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId] });
    },
    onError: (err) =>
      toast({ title: 'Assign failed', description: err.message, variant: 'danger' }),
  });

  const evaluateMutation = useMutation({
    mutationFn: (submissionId) =>
      api.post(`/submissions/${submissionId}/evaluate`, {
        scores: criteria.map((c) => ({
          criterionId: c.id,
          score: Number(scores[c.id]?.score ?? 0),
          comment: scores[c.id]?.comment || '',
        })),
        feedback,
        recommendation,
        releaseFeedbackToTeam: true,
      }),
    onSuccess: () => {
      toast({ title: 'Evaluation recorded', variant: 'success' });
      setFeedback('');
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId, 'submissions'] });
    },
    onError: (err) =>
      toast({ title: 'Evaluation failed', description: err.message, variant: 'danger' }),
  });

  const revisionMutation = useMutation({
    mutationFn: (submissionId) =>
      api.post(`/submissions/${submissionId}/request-revision`, { reason: revisionReason }),
    onSuccess: () => {
      toast({ title: 'Revision requested', variant: 'info' });
      setRevisionReason('');
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId, 'submissions'] });
    },
    onError: (err) =>
      toast({ title: 'Revision request failed', description: err.message, variant: 'danger' }),
  });

  const finalizeMutation = useMutation({
    mutationFn: (submissionId) =>
      api.post(`/submissions/${submissionId}/finalize`, {
        outcome: finalOutcome,
        decisionNote: finalNote,
        releaseAllFeedback: true,
      }),
    onSuccess: () => {
      toast({ title: 'Submission finalized', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId] });
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId, 'submissions'] });
    },
    onError: (err) =>
      toast({ title: 'Finalization failed', description: err.message, variant: 'danger' }),
  });

  return (
    <div className="space-y-6">
      {isOrgManager && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Assign Evaluator</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (evalIdentifier.trim()) assignMutation.mutate();
              }}
            >
              <Input
                placeholder="Evaluator email or username"
                className="max-w-xs"
                value={evalIdentifier}
                onChange={(e) => setEvalIdentifier(e.target.value)}
              />
              <Button
                type="submit"
                size="sm"
                disabled={!evalIdentifier.trim() || assignMutation.isPending}
              >
                Assign Evaluator
              </Button>
            </form>
            {(evaluatorsQuery.data ?? []).length > 0 && (
              <div className="flex flex-wrap gap-2 text-xs">
                {evaluatorsQuery.data.map((ev) => (
                  <Badge key={ev.id} variant="outline">
                    {ev.evaluatorDisplayName} (@{ev.evaluatorUsername})
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {!latestSub ? (
        <InlineAlert
          tone="info"
          title="No deliverables submitted yet"
          description="Evaluation controls unlock once the team submits Deliverables v1."
        />
      ) : (
        <>
          {(isEvaluator || isOrgManager) && latestSub.status !== 'FINALIZED' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ClipboardCheck className="h-4 w-4 text-[var(--accent)]" />
                  Score Submission v{latestSub.versionNumber}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {criteria.map((c) => (
                  <div
                    key={c.id}
                    className="grid gap-2 sm:grid-cols-12 items-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3 text-sm"
                  >
                    <div className="sm:col-span-5">
                      <p className="font-medium text-[var(--text)]">{c.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        Weight {c.weightPercent}% · Max {c.maxScore}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <Input
                        type="number"
                        min={0}
                        max={c.maxScore}
                        aria-label={`Score for ${c.name}`}
                        value={scores[c.id]?.score ?? 0}
                        onChange={(e) =>
                          setScores((prev) => ({
                            ...prev,
                            [c.id]: { ...(prev[c.id] || {}), score: Number(e.target.value) },
                          }))
                        }
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <Input
                        placeholder="Criterion note"
                        value={scores[c.id]?.comment ?? ''}
                        onChange={(e) =>
                          setScores((prev) => ({
                            ...prev,
                            [c.id]: { ...(prev[c.id] || {}), comment: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>
                ))}

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <Label>Recommendation</Label>
                    <Select value={recommendation} onValueChange={setRecommendation}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ACCEPT">Accept</SelectItem>
                        <SelectItem value="ACCEPT_WITH_CONDITIONS">
                          Accept with Conditions
                        </SelectItem>
                        <SelectItem value="REQUEST_REVISION">Request Revision</SelectItem>
                        <SelectItem value="REJECT">Reject</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="eval-fb">Overall Evaluation Feedback *</Label>
                    <Textarea
                      id="eval-fb"
                      rows={2}
                      className="mt-1"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                    />
                  </div>
                </div>

                <Button
                  disabled={feedback.trim().length < 10 || evaluateMutation.isPending}
                  onClick={() => evaluateMutation.mutate(latestSub.id)}
                >
                  Submit Rubric Score
                </Button>
              </CardContent>
            </Card>
          )}

          {isOrgManager && latestSub.status !== 'FINALIZED' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Publisher Finalization &amp; Revision Controls
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="rev-reason">Request Revision Reason</Label>
                  <Textarea
                    id="rev-reason"
                    rows={2}
                    value={revisionReason}
                    onChange={(e) => setRevisionReason(e.target.value)}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={revisionReason.trim().length < 5 || revisionMutation.isPending}
                    onClick={() => revisionMutation.mutate(latestSub.id)}
                  >
                    Request Revision
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label>Final Outcome Decision</Label>
                  <Select value={finalOutcome} onValueChange={setFinalOutcome}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACCEPTED">Accepted</SelectItem>
                      <SelectItem value="ACCEPTED_WITH_CONDITIONS">
                        Accepted with Conditions
                      </SelectItem>
                      <SelectItem value="NEEDS_REVISION">Needs Revision</SelectItem>
                      <SelectItem value="NOT_ACCEPTED">Not Accepted</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    value={finalNote}
                    onChange={(e) => setFinalNote(e.target.value)}
                    placeholder="Final decision note"
                  />
                  <Button
                    size="sm"
                    disabled={finalizeMutation.isPending}
                    onClick={() => finalizeMutation.mutate(latestSub.id)}
                  >
                    Finalize Submission Outcome
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {latestSub.evaluations?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Released Rubric Evaluations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {latestSub.evaluations.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3.5 text-sm space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong>{ev.evaluatorDisplayName}</strong>
                      <div className="flex items-center gap-2">
                        <Badge variant="accent">Weighted Score: {ev.weightedScore}%</Badge>
                        <Badge variant={statusToBadgeVariant(ev.recommendation)}>
                          {ev.recommendation}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-[var(--text-muted)]">{ev.feedback}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

export function ImpactTab({ workspaceId, canWrite, isOrgManager }) {
  const { toast } = useToast();
  const qc = useQueryClient();

  const [solTitle, setSolTitle] = useState('');
  const [outcomeSummary, setOutcomeSummary] = useState('');
  const [validationNotes, setValidationNotes] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [visibility, setVisibility] = useState('PUBLIC');

  const [metricName, setMetricName] = useState('');
  const [metricValue, setMetricValue] = useState('');
  const [unit, setUnit] = useState('');
  const [baselineValue, setBaselineValue] = useState('');
  const [measurementMethod, setMeasurementMethod] = useState('');

  const solutionQuery = useQuery({
    queryKey: ['workspaces', workspaceId, 'solution'],
    queryFn: () => api.get(`/workspaces/${workspaceId}/solution`),
    retry: false,
  });

  const createSolutionMutation = useMutation({
    mutationFn: () =>
      api.post(`/workspaces/${workspaceId}/complete-solution`, {
        title: solTitle,
        outcomeSummary,
        validationNotes: validationNotes || null,
        demoUrl: demoUrl || null,
        visibility,
        impactMetrics: metricName.trim()
          ? [
              {
                metricName,
                metricValue,
                unit,
                baselineValue: baselineValue || null,
                measurementMethod,
              },
            ]
          : [],
      }),
    onSuccess: () => {
      toast({ title: 'Solution published to Impact Registry', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId, 'solution'] });
      qc.invalidateQueries({ queryKey: ['solutions'] });
    },
    onError: (err) =>
      toast({ title: 'Publish failed', description: err.message, variant: 'danger' }),
  });

  const addMetricMutation = useMutation({
    mutationFn: (solutionId) =>
      api.post(`/solutions/${solutionId}/metrics`, {
        metricName,
        metricValue,
        unit,
        baselineValue: baselineValue || null,
        measurementMethod,
      }),
    onSuccess: () => {
      toast({ title: 'Impact metric added', variant: 'success' });
      setMetricName('');
      setMetricValue('');
      setUnit('');
      setBaselineValue('');
      setMeasurementMethod('');
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId, 'solution'] });
    },
    onError: (err) =>
      toast({ title: 'Metric failed', description: err.message, variant: 'danger' }),
  });

  const confirmMutation = useMutation({
    mutationFn: (sol) =>
      api.post(`/solutions/${sol.id}/confirm`, {
        verificationStatus: 'PUBLISHER_CONFIRMED',
        confirmedMetricIds: (sol.impactMetrics || []).map((m) => m.id),
      }),
    onSuccess: () => {
      toast({ title: 'Solution confirmed by publisher', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId, 'solution'] });
      qc.invalidateQueries({ queryKey: ['solutions'] });
    },
    onError: (err) =>
      toast({ title: 'Confirm failed', description: err.message, variant: 'danger' }),
  });

  const sol = solutionQuery.data;

  if (!sol && (canWrite || isOrgManager)) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Award className="h-4 w-4 text-[var(--accent)]" /> Publish Completed Solution &amp;
            Impact Case Study
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-[var(--text-muted)]">
            Once an accepted deliverable is finalized, publish the verified case study and
            baseline-referenced metrics to the Public Impact Registry.
          </p>
          <div>
            <Label htmlFor="sol-title">Case Study Title *</Label>
            <Input
              id="sol-title"
              className="mt-1"
              value={solTitle}
              onChange={(e) => setSolTitle(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="sol-out">Outcome Summary *</Label>
            <Textarea
              id="sol-out"
              rows={3}
              className="mt-1"
              value={outcomeSummary}
              onChange={(e) => setOutcomeSummary(e.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="sol-val">Validation &amp; Pilot Evidence</Label>
              <Input
                id="sol-val"
                className="mt-1"
                value={validationNotes}
                onChange={(e) => setValidationNotes(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="sol-url">Demo URL</Label>
              <Input
                id="sol-url"
                className="mt-1"
                placeholder="https://..."
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
              />
            </div>
          </div>

          <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3 space-y-2">
            <p className="text-xs font-semibold text-[var(--text)]">
              Initial Impact Metric (optional)
            </p>
            <div className="grid gap-2 sm:grid-cols-4">
              <Input
                placeholder="Metric name"
                value={metricName}
                onChange={(e) => setMetricName(e.target.value)}
              />
              <Input
                placeholder="Value (e.g. 42)"
                value={metricValue}
                onChange={(e) => setMetricValue(e.target.value)}
              />
              <Input
                placeholder="Unit (e.g. seconds)"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
              <Input
                placeholder="Baseline (e.g. 135s)"
                value={baselineValue}
                onChange={(e) => setBaselineValue(e.target.value)}
              />
            </div>
            <Input
              placeholder="Measurement method (min 5 chars)"
              value={measurementMethod}
              onChange={(e) => setMeasurementMethod(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <Select value={visibility} onValueChange={setVisibility}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PUBLIC">Public Registry</SelectItem>
                <SelectItem value="ORGANIZATION">Org Only</SelectItem>
                <SelectItem value="PRIVATE">Private</SelectItem>
              </SelectContent>
            </Select>

            <Button
              disabled={
                solTitle.trim().length < 4 ||
                outcomeSummary.trim().length < 20 ||
                createSolutionMutation.isPending
              }
              onClick={() => createSolutionMutation.mutate()}
            >
              Publish Solution
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!sol) {
    return (
      <InlineAlert
        tone="info"
        title="No published solution yet"
        description="A finalized deliverable can be graduated into a verified solution here."
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant={statusToBadgeVariant(sol.verificationStatus)}>
              {sol.verificationStatus}
            </Badge>
            <Link
              to={`/solutions/${sol.slug}`}
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              View Public Case Study →
            </Link>
          </div>
          <h2 className="text-xl font-bold text-[var(--text)]">{sol.title}</h2>
          <p className="text-sm text-[var(--text-muted)]">{sol.outcomeSummary}</p>
          {sol.canPublisherConfirm && (
            <Button
              size="sm"
              onClick={() => confirmMutation.mutate(sol)}
              disabled={confirmMutation.isPending}
            >
              <CheckCircle2 className="h-4 w-4" /> Confirm Solution &amp; Metrics as Publisher
            </Button>
          )}
        </CardContent>
      </Card>

      {(canWrite || isOrgManager) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Verified Impact Metric</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-4">
              <Input
                placeholder="Metric name"
                value={metricName}
                onChange={(e) => setMetricName(e.target.value)}
              />
              <Input
                placeholder="Value"
                value={metricValue}
                onChange={(e) => setMetricValue(e.target.value)}
              />
              <Input placeholder="Unit" value={unit} onChange={(e) => setUnit(e.target.value)} />
              <Input
                placeholder="Baseline"
                value={baselineValue}
                onChange={(e) => setBaselineValue(e.target.value)}
              />
            </div>
            <Input
              placeholder="Measurement method"
              value={measurementMethod}
              onChange={(e) => setMeasurementMethod(e.target.value)}
            />
            <Button
              size="sm"
              disabled={
                !metricName.trim() ||
                !metricValue.trim() ||
                measurementMethod.trim().length < 5 ||
                addMetricMutation.isPending
              }
              onClick={() => addMetricMutation.mutate(sol.id)}
            >
              <Plus className="h-3.5 w-3.5" /> Add Impact Metric
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
