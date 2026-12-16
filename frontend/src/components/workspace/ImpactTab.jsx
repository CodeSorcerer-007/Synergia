import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { FormField, Input, Textarea } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ShowcaseBadge,
  VerificationBadge,
} from '@/components/ui/primitives';
import { ConfirmDialog } from '@/components/ui/overlay';
import { EmptyState, ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';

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
  const [confirmOpen, setConfirmOpen] = useState(false);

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
      setConfirmOpen(false);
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
  if (solutionQuery.isError) {
    return (
      <ErrorState
        title="Could not load solution record"
        message={solutionQuery.error?.message || 'Unable to check workspace impact record.'}
        onRetry={() => solutionQuery.refetch()}
      />
    );
  }
  const sol = solutionQuery.data;
  const canGraduate = workspace.workspaceRole === 'TEAM_LEAD' || workspace.isOrgManager;

  if (!sol) {
    if (!canGraduate) {
      return (
        <EmptyState
          title="No published solution yet"
          description={
            workspace.isEvaluator
              ? 'Once evaluation is finalized and the team lead or challenge publisher graduates this deliverable, its public case study and impact metrics will appear here.'
              : 'Once your team’s deliverable is accepted and finalized, your team lead or the challenge publisher can graduate it to the Public Impact Registry.'
          }
        />
      );
    }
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
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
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
              <VerificationBadge
                status={sol.verificationStatus}
                showcase={Boolean(sol.sampleDemo)}
              />
              {sol.sampleDemo ? <ShowcaseBadge kind="solution" /> : null}
            </div>
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">{sol.title}</h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to={`/solutions/${sol.slug}`}>View Public Case Study</Link>
            </Button>
            {sol.canPublisherConfirm &&
            !sol.sampleDemo &&
            sol.verificationStatus !== 'PUBLISHER_CONFIRMED' ? (
              <Button
                type="button"
                size="sm"
                loading={confirmMutation.isPending}
                onClick={() => setConfirmOpen(true)}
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
                  <VerificationBadge
                    status={m.verificationStatus}
                    showcase={Boolean(sol.sampleDemo)}
                    showIcon={false}
                  />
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

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm solution outcome as publisher?"
        description="This permanently updates the public verification tier to Publisher Confirmed and confirms all attached impact metrics."
        confirmLabel="Confirm Solution"
        variant="primary"
        loading={confirmMutation.isPending}
        onConfirm={() => confirmMutation.mutate(sol)}
      />
    </div>
  );
}
