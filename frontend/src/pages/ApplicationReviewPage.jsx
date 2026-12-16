import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MessageSquare,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { api } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { FormField, Input, Textarea } from '@/components/ui/input';
import { Badge, Card, statusToBadgeVariant } from '@/components/ui/primitives';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/overlay';
import { EmptyState, ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { formatDateTime, humanizeToken } from '@/lib/formatters';

export function ApplicationReviewPage() {
  const { slug, challengeId } = useParams();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [clarifyApp, setClarifyApp] = useState(null);
  const [question, setQuestion] = useState('');
  const [acceptApp, setAcceptApp] = useState(null);
  const [teamName, setTeamName] = useState('');
  const [acceptNote, setAcceptNote] = useState('');
  const [rejectApp, setRejectApp] = useState(null);
  const [rejectNote, setRejectNote] = useState('');

  const challengeQuery = useQuery({
    queryKey: ['challenge-review-header', challengeId],
    queryFn: () => api.get(`/challenges/${challengeId}`),
  });

  const appsQuery = useQuery({
    queryKey: ['challenge-applications', challengeId],
    queryFn: () => api.get(`/challenges/${challengeId}/applications?size=50`),
  });

  const refreshApps = () => {
    queryClient.invalidateQueries({ queryKey: ['challenge-applications', challengeId] });
    queryClient.invalidateQueries({ queryKey: ['org-dashboard'] });
  };

  const shortlistMutation = useMutation({
    mutationFn: (id) => api.post(`/applications/${id}/shortlist`, {}),
    onSuccess: () => {
      notify({ title: 'Applicant shortlisted', tone: 'success' });
      refreshApps();
    },
    onError: (err) => notify({ title: 'Action failed', description: err.message, tone: 'danger' }),
  });

  const clarifyMutation = useMutation({
    mutationFn: ({ id, prompt }) =>
      api.post(`/applications/${id}/request-clarification`, { prompt }),
    onSuccess: () => {
      setClarifyApp(null);
      setQuestion('');
      notify({ title: 'Clarification request sent', tone: 'success' });
      refreshApps();
    },
    onError: (err) => notify({ title: 'Request failed', description: err.message, tone: 'danger' }),
  });

  const acceptMutation = useMutation({
    mutationFn: ({ id, createTeamName, note }) =>
      api.post(`/applications/${id}/accept`, {
        createTeamName: createTeamName.trim() || null,
        note: note.trim() || null,
      }),
    onSuccess: () => {
      setAcceptApp(null);
      setTeamName('');
      setAcceptNote('');
      notify({
        title: 'Applicant accepted and workspace provisioned',
        description: 'A dedicated team workspace is now active.',
        tone: 'success',
      });
      refreshApps();
    },
    onError: (err) =>
      notify({ title: 'Acceptance failed', description: err.message, tone: 'danger' }),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, note }) => api.post(`/applications/${id}/reject`, { note }),
    onSuccess: () => {
      setRejectApp(null);
      setRejectNote('');
      notify({ title: 'Application rejected', tone: 'info' });
      refreshApps();
    },
    onError: (err) =>
      notify({ title: 'Rejection failed', description: err.message, tone: 'danger' }),
  });

  if (appsQuery.isLoading) {
    return (
      <div className="synergia-container py-10">
        <PageSkeleton rows={3} />
      </div>
    );
  }

  if (appsQuery.isError) {
    return (
      <div className="synergia-container py-10">
        <ErrorState message={appsQuery.error?.message} onRetry={() => appsQuery.refetch()} />
      </div>
    );
  }

  const allApps = appsQuery.data?.content || [];
  const filtered =
    statusFilter === 'ALL'
      ? allApps
      : statusFilter === 'CLARIFICATION_NEEDED'
        ? allApps.filter(
            (a) =>
              Boolean(a.clarificationPrompt) &&
              !a.clarificationResponse &&
              !['ACCEPTED', 'REJECTED', 'WITHDRAWN'].includes(a.status)
          )
        : allApps.filter((a) => a.status === statusFilter);

  const filterTabs = [
    { id: 'ALL', label: 'All' },
    { id: 'SUBMITTED', label: 'Submitted' },
    { id: 'UNDER_REVIEW', label: 'Under Review' },
    { id: 'CLARIFICATION_NEEDED', label: 'Awaiting Reply' },
    { id: 'SHORTLISTED', label: 'Shortlisted' },
    { id: 'ACCEPTED', label: 'Accepted' },
    { id: 'REJECTED', label: 'Rejected' },
  ];

  return (
    <div className="synergia-container py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <Link
          to={`/org/${slug}`}
          className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Organization Console</span>
        </Link>
      </div>

      <header className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Applicant Triage
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {challengeQuery.data?.title || 'Challenge Applications'}
          </h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={statusFilter === tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                statusFilter === tab.id
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {filtered.length === 0 ? (
        <EmptyState
          title="No applications in this stage"
          description="Applications matching the selected review status appear here."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const canTriage = !['ACCEPTED', 'REJECTED', 'WITHDRAWN'].includes(app.status);
            return (
              <Card key={app.id} className="p-5 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/builders/${app.applicantUsername}`}
                        className="text-base font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                      >
                        {app.applicantDisplayName}
                      </Link>
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        @{app.applicantUsername}
                      </span>
                      <Badge variant={statusToBadgeVariant(app.status)}>
                        {humanizeToken(app.status)}
                      </Badge>
                      {app.clarificationPrompt &&
                      !app.clarificationResponse &&
                      !['ACCEPTED', 'REJECTED', 'WITHDRAWN'].includes(app.status) ? (
                        <Badge variant="warning">Awaiting Reply</Badge>
                      ) : null}
                      {app.clarificationResponse &&
                      !['ACCEPTED', 'REJECTED', 'WITHDRAWN'].includes(app.status) ? (
                        <Badge variant="success">Clarification Replied</Badge>
                      ) : null}
                    </div>
                    {app.applicantHeadline ? (
                      <p className="text-xs text-[var(--text-secondary)]">
                        {app.applicantHeadline}
                      </p>
                    ) : null}
                    <p className="text-xs text-[var(--text-muted)]">
                      Availability: {app.availabilityNote || 'Not specified'} · Submitted{' '}
                      {formatDateTime(app.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {app.assignedWorkspaceId ? (
                      <Button asChild size="sm">
                        <Link to={`/workspaces/${app.assignedWorkspaceId}`}>
                          Open Workspace
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    ) : null}

                    {canTriage ? (
                      <>
                        {app.status !== 'SHORTLISTED' ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            loading={shortlistMutation.isPending}
                            onClick={() => shortlistMutation.mutate(app.id)}
                          >
                            Shortlist
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setClarifyApp(app);
                            setQuestion('');
                          }}
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          Ask Clarification
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setAcceptApp(app);
                            setTeamName('');
                            setAcceptNote('Accepted into active challenge cohort.');
                          }}
                        >
                          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Accept
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setRejectApp(app);
                            setRejectNote('');
                          }}
                        >
                          Reject
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2 text-xs text-[var(--text-secondary)] border-t border-[var(--border-hairline)] pt-3">
                  <div>
                    <p className="font-semibold text-[var(--text-primary)] mb-1">Motivation</p>
                    <p className="leading-relaxed">{app.motivation}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[var(--text-primary)] mb-1">
                      Proposed Contribution
                    </p>
                    <p className="leading-relaxed">{app.proposedContribution}</p>
                  </div>
                </div>

                {app.clarificationPrompt || app.clarificationResponse ? (
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-3.5 space-y-2 text-xs">
                    {app.clarificationPrompt ? (
                      <p>
                        <strong className="text-[var(--text-primary)]">Reviewer Question: </strong>
                        <span className="text-[var(--text-secondary)]">
                          {app.clarificationPrompt}
                        </span>
                      </p>
                    ) : null}
                    {app.clarificationResponse ? (
                      <p>
                        <strong className="text-[var(--success)]">Applicant Reply: </strong>
                        <span className="text-[var(--text-primary)]">
                          {app.clarificationResponse}
                        </span>
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      {/* Clarification Modal */}
      <Dialog open={Boolean(clarifyApp)} onOpenChange={(o) => !o && setClarifyApp(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Request Applicant Clarification</DialogTitle>
            <DialogDescription>
              Ask {clarifyApp?.applicantDisplayName} a specific scope or availability question.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!clarifyApp || question.trim().length < 5) return;
              clarifyMutation.mutate({ id: clarifyApp.id, prompt: question.trim() });
            }}
          >
            <FormField label="Question" htmlFor="clarify-question" required>
              <Textarea
                id="clarify-question"
                required
                minLength={5}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about availability, edge cases, or verification capability..."
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setClarifyApp(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={clarifyMutation.isPending}>
                Send Question
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Accept & Provision Workspace Modal */}
      <Dialog open={Boolean(acceptApp)} onOpenChange={(o) => !o && setAcceptApp(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Accept {acceptApp?.applicantDisplayName}</DialogTitle>
            <DialogDescription>
              Accepting provisions a team and private collaborative workspace atomically.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!acceptApp) return;
              acceptMutation.mutate({
                id: acceptApp.id,
                createTeamName: teamName,
                note: acceptNote,
              });
            }}
          >
            <FormField label="New Team Name" htmlFor="accept-team-name" required>
              <Input
                id="accept-team-name"
                required
                minLength={2}
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g. River Sync Collective"
              />
            </FormField>
            <FormField label="Onboarding Note (optional)" htmlFor="accept-note">
              <Input
                id="accept-note"
                value={acceptNote}
                onChange={(e) => setAcceptNote(e.target.value)}
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAcceptApp(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={acceptMutation.isPending}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Confirm Acceptance
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reject Confirmation Dialog */}
      <Dialog open={Boolean(rejectApp)} onOpenChange={(o) => !o && setRejectApp(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Application</DialogTitle>
            <DialogDescription>
              Provide constructive decision notes for {rejectApp?.applicantDisplayName}.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!rejectApp) return;
              rejectMutation.mutate({
                id: rejectApp.id,
                note: rejectNote.trim() || 'Not selected for this cohort.',
              });
            }}
          >
            <FormField label="Decision Feedback" htmlFor="reject-note">
              <Textarea
                id="reject-note"
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Optional feedback explaining fit gaps..."
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRejectApp(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" loading={rejectMutation.isPending}>
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                Confirm Rejection
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
