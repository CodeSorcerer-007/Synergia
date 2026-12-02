import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, HelpCircle, Star, XCircle } from 'lucide-react';
import { api } from '@/lib/api/client';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Badge, Card, CardContent, statusToBadgeVariant } from '@/components/ui/primitives';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/overlay';
import { EmptyState, ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';

export function ApplicationReviewPage() {
  const { slug, challengeId } = useParams();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [clarifyTarget, setClarifyTarget] = useState(null);
  const [clarifyPrompt, setClarifyPrompt] = useState('');
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [acceptTeamId, setAcceptTeamId] = useState('NEW');
  const [newTeamName, setNewTeamName] = useState('');
  const [decisionNote, setDecisionNote] = useState('');

  const challengeQuery = useQuery({
    queryKey: ['challenges', 'id', challengeId],
    queryFn: () => api.get(`/challenges/${challengeId}`),
  });

  const appsQuery = useQuery({
    queryKey: ['challenges', challengeId, 'applications'],
    queryFn: () => api.get(`/challenges/${challengeId}/applications?size=50`),
  });

  const teamsQuery = useQuery({
    queryKey: ['challenges', challengeId, 'teams'],
    queryFn: () => api.get(`/challenges/${challengeId}/teams`),
  });

  const refreshApps = () => {
    qc.invalidateQueries({ queryKey: ['challenges', challengeId, 'applications'] });
    qc.invalidateQueries({ queryKey: ['challenges', challengeId, 'teams'] });
    qc.invalidateQueries({ queryKey: ['organizations'] });
  };

  const shortlistMutation = useMutation({
    mutationFn: (id) =>
      api.post(`/applications/${id}/shortlist`, { note: 'Shortlisted for final team placement.' }),
    onSuccess: () => {
      toast({ title: 'Application shortlisted', variant: 'success' });
      refreshApps();
    },
    onError: (err) =>
      toast({ title: 'Shortlist failed', description: err.message, variant: 'danger' }),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, note }) =>
      api.post(`/applications/${id}/reject`, {
        note: note || 'Thank you for applying; capacity is full for this cohort.',
      }),
    onSuccess: () => {
      toast({ title: 'Application declined', variant: 'info' });
      refreshApps();
    },
    onError: (err) =>
      toast({ title: 'Reject failed', description: err.message, variant: 'danger' }),
  });

  const clarifyMutation = useMutation({
    mutationFn: () =>
      api.post(`/applications/${clarifyTarget.id}/request-clarification`, {
        prompt: clarifyPrompt,
      }),
    onSuccess: () => {
      toast({ title: 'Clarification request sent to applicant', variant: 'success' });
      setClarifyTarget(null);
      setClarifyPrompt('');
      refreshApps();
    },
    onError: (err) =>
      toast({ title: 'Clarification failed', description: err.message, variant: 'danger' }),
  });

  const acceptMutation = useMutation({
    mutationFn: () =>
      api.post(`/applications/${acceptTarget.id}/accept`, {
        note: decisionNote || 'Accepted into active challenge workspace.',
        targetTeamId: acceptTeamId !== 'NEW' ? acceptTeamId : null,
        createTeamName:
          acceptTeamId === 'NEW'
            ? newTeamName.trim() || `${acceptTarget.applicantDisplayName} Squad`
            : null,
      }),
    onSuccess: () => {
      toast({ title: 'Applicant accepted & assigned to workspace', variant: 'success' });
      setAcceptTarget(null);
      setNewTeamName('');
      setDecisionNote('');
      refreshApps();
    },
    onError: (err) =>
      toast({ title: 'Acceptance failed', description: err.message, variant: 'danger' }),
  });

  if (challengeQuery.isLoading || appsQuery.isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <PageSkeleton cards={3} />
      </div>
    );
  }

  if (appsQuery.isError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ErrorState message={appsQuery.error?.message || 'Unable to load applications.'} />
      </div>
    );
  }

  const ch = challengeQuery.data;
  const apps = appsQuery.data?.content ?? [];
  const teams = teamsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <Link
          to={`/org/${slug}`}
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Organization Console
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text)]">
          Application Triage
        </h1>
        {ch && (
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {ch.title} ({apps.length} applications)
          </p>
        )}
      </div>

      {apps.length === 0 ? (
        <EmptyState
          title="No applications yet"
          description="Applications appear here once builders submit proposals."
        />
      ) : (
        <div className="space-y-4">
          {apps.map((app) => {
            const actionable = !['ACCEPTED', 'REJECTED', 'WITHDRAWN'].includes(app.status);
            return (
              <Card key={app.id}>
                <CardContent className="pt-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={statusToBadgeVariant(app.status)}>
                          {app.status?.replaceAll('_', ' ')}
                        </Badge>
                        <span className="text-xs text-[var(--text-muted)]">
                          Submitted {formatDate(app.createdAt)}
                        </span>
                      </div>
                      <h2 className="mt-1.5 text-lg font-semibold text-[var(--text)]">
                        <Link
                          to={`/builders/${app.applicantUsername}`}
                          className="hover:text-[var(--accent)]"
                        >
                          {app.applicantDisplayName}
                        </Link>{' '}
                        <span className="text-sm font-normal text-[var(--text-muted)]">
                          @{app.applicantUsername}
                        </span>
                      </h2>
                      {app.applicantHeadline && (
                        <p className="text-xs text-[var(--text-muted)]">{app.applicantHeadline}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {app.assignedWorkspaceId && (
                        <Button size="sm" asChild>
                          <Link to={`/workspaces/${app.assignedWorkspaceId}`}>Open Workspace</Link>
                        </Button>
                      )}
                      {actionable && (
                        <>
                          {app.status !== 'SHORTLISTED' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => shortlistMutation.mutate(app.id)}
                            >
                              <Star className="h-3.5 w-3.5" /> Shortlist
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setClarifyTarget(app);
                              setClarifyPrompt('');
                            }}
                          >
                            <HelpCircle className="h-3.5 w-3.5" /> Ask Clarification
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => {
                              setAcceptTarget(app);
                              setAcceptTeamId(teams[0]?.id || 'NEW');
                              setDecisionNote('');
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => rejectMutation.mutate({ id: app.id })}
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2 text-sm">
                    <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3">
                      <p className="text-xs font-semibold text-[var(--text-muted)]">Motivation</p>
                      <p className="mt-1 text-[var(--text)]">{app.motivation}</p>
                    </div>
                    <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3">
                      <p className="text-xs font-semibold text-[var(--text-muted)]">
                        Proposed Contribution · {app.availabilityNote}
                      </p>
                      <p className="mt-1 text-[var(--text)]">{app.proposedContribution}</p>
                    </div>
                  </div>

                  {app.clarificationPrompt && (
                    <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs space-y-1">
                      <p className="font-semibold text-[var(--text)]">
                        Clarification asked: {app.clarificationPrompt}
                      </p>
                      {app.clarificationResponse && (
                        <p className="text-[var(--success)]">
                          Applicant answered: {app.clarificationResponse}
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(clarifyTarget)} onOpenChange={(o) => !o && setClarifyTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Request Clarification from {clarifyTarget?.applicantDisplayName}
            </DialogTitle>
          </DialogHeader>
          <div className="mt-3 space-y-4">
            <div>
              <Label htmlFor="clar-prompt">Question</Label>
              <Textarea
                id="clar-prompt"
                rows={3}
                className="mt-1"
                value={clarifyPrompt}
                onChange={(e) => setClarifyPrompt(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setClarifyTarget(null)}>
                Cancel
              </Button>
              <Button
                disabled={clarifyPrompt.trim().length < 5 || clarifyMutation.isPending}
                onClick={() => clarifyMutation.mutate()}
              >
                Send Question
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(acceptTarget)} onOpenChange={(o) => !o && setAcceptTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Accept {acceptTarget?.applicantDisplayName} &amp; Assign Workspace
            </DialogTitle>
          </DialogHeader>
          <div className="mt-3 space-y-4">
            <div>
              <Label>Team Placement</Label>
              <Select value={acceptTeamId} onValueChange={setAcceptTeamId}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NEW">Create New Team &amp; Workspace</SelectItem>
                  {teams.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      Assign to {t.name} ({t.activeMembers?.length || 0}/{t.maxSize})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {acceptTeamId === 'NEW' && (
              <div>
                <Label htmlFor="acc-team-name">New Team Name</Label>
                <Input
                  id="acc-team-name"
                  className="mt-1"
                  placeholder="e.g. Harbor Sensors Squad"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                />
              </div>
            )}

            <div>
              <Label htmlFor="acc-note">Welcome / Decision Note</Label>
              <Textarea
                id="acc-note"
                rows={2}
                className="mt-1"
                value={decisionNote}
                onChange={(e) => setDecisionNote(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAcceptTarget(null)}>
                Cancel
              </Button>
              <Button disabled={acceptMutation.isPending} onClick={() => acceptMutation.mutate()}>
                Confirm Acceptance
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
