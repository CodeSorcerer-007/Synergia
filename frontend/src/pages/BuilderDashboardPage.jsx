import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, ClipboardList, FolderKanban, Sparkles } from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Label, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import {
  EmptyState,
  ErrorState,
  InlineAlert,
  PageSkeleton,
  useToast,
} from '@/components/feedback/Feedback';

export function BuilderDashboardPage() {
  const { user } = useAuth();
  const dashQuery = useQuery({
    queryKey: ['dashboard', 'builder'],
    queryFn: () => api.get('/users/me/dashboard'),
  });

  if (dashQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <PageSkeleton cards={4} />
      </div>
    );
  }

  if (dashQuery.isError) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <ErrorState
          message={dashQuery.error?.message || 'Unable to load dashboard.'}
          onRetry={() => dashQuery.refetch()}
        />
      </div>
    );
  }

  const d = dashQuery.data;
  const completion = d.profile?.profileCompletion?.completionPercent ?? 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
            Welcome back, {user?.displayName || d.profile?.displayName}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Track assigned workspace tasks, active challenge applications, and deterministic skill
            matches.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to="/challenges">Browse Challenges</Link>
          </Button>
          <Button size="sm" asChild>
            <Link to="/organizations/new">Create Organization</Link>
          </Button>
        </div>
      </div>

      {completion < 100 && (
        <InlineAlert
          tone="info"
          title={`Profile completion: ${completion}%`}
          description="Complete your skills, weekly availability, and headline to unlock accurate deterministic challenge matching."
          action={
            <Button size="sm" variant="outline" asChild>
              <Link to="/settings/profile">Complete Profile</Link>
            </Button>
          }
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-[var(--text-muted)]">Active Workspaces</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text)]">
              {d.workspaces?.length ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-[var(--text-muted)]">Open Assigned Tasks</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text)]">
              {d.assignedTasks?.length ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-[var(--text-muted)]">Applications Submitted</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text)]">
              {d.applications?.length ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-[var(--text-muted)]">Unread Notifications</p>
            <p className="mt-1 text-2xl font-bold text-[var(--accent)]">
              {d.unreadNotifications ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <FolderKanban className="h-4 w-4 text-[var(--accent)]" /> Your Workspaces
            </CardTitle>
            <Link
              to="/workspaces"
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              All workspaces
            </Link>
          </CardHeader>
          <CardContent>
            {!d.workspaces?.length ? (
              <EmptyState
                title="No workspaces yet"
                description="Apply to an open challenge or join an accepted team via invite code."
                action={
                  <Button size="sm" asChild>
                    <Link to="/workspaces">Manage Teams &amp; Invites</Link>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-3">
                {d.workspaces.map((ws) => (
                  <Link
                    key={ws.workspaceId}
                    to={`/workspaces/${ws.workspaceId}`}
                    className="block rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3.5 transition-colors hover:border-[var(--accent)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[var(--text)]">{ws.title}</span>
                      <Badge variant="accent">{ws.overallProgressPercent}%</Badge>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">{ws.challengeTitle}</p>
                    <div className="mt-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span>Role: {ws.myRole?.replaceAll('_', ' ')}</span>
                      <span>{ws.openTaskCount} open tasks</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <ClipboardList className="h-4 w-4 text-[var(--accent)]" /> Assigned Tasks
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!d.assignedTasks?.length ? (
              <p className="text-sm text-[var(--text-muted)]">
                No tasks currently assigned to you.
              </p>
            ) : (
              <div className="space-y-2.5">
                {d.assignedTasks.slice(0, 6).map((t) => (
                  <Link
                    key={t.id}
                    to={`/workspaces/${t.workspaceId}?tab=plan`}
                    className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3 hover:border-[var(--border-strong)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--text)]">{t.title}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {t.priority} · {t.milestoneTitle || 'Unassigned milestone'}
                      </p>
                    </div>
                    <Badge variant={statusToBadgeVariant(t.status)}>
                      {t.status?.replaceAll('_', ' ')}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-4 w-4 text-[var(--accent)]" /> Recommended Challenges for Your
              Profile
            </CardTitle>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Transparent deterministic match scores computed from skill overlap, domain interests,
              availability, and experience level.
            </p>
          </div>
          <Link
            to="/applications"
            className="text-xs font-medium text-[var(--accent)] hover:underline"
          >
            View My Applications
          </Link>
        </CardHeader>
        <CardContent>
          {!d.recommendations?.length ? (
            <p className="text-sm text-[var(--text-muted)]">
              {d.profile?.matchingOptOut
                ? 'Recommendations paused because matching opt-out is enabled in your profile settings.'
                : 'Add skills in Profile Settings to see ranked challenge recommendations.'}
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {d.recommendations.map((rec) => (
                <div
                  key={rec.challengeId}
                  className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="accent">{rec.matchScore}% match</Badge>
                      <span className="text-xs text-[var(--text-muted)]">{rec.categoryName}</span>
                    </div>
                    <h3 className="mt-2 font-semibold text-sm text-[var(--text)]">
                      <Link to={`/challenges/${rec.slug}`} className="hover:text-[var(--accent)]">
                        {rec.title}
                      </Link>
                    </h3>
                    <ul className="mt-2 space-y-1 text-xs text-[var(--text-muted)]">
                      {rec.reasons?.map((reason, idx) => (
                        <li key={idx} className="flex items-start gap-1">
                          <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[var(--success)]" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    to={`/challenges/${rec.slug}`}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                  >
                    Inspect challenge <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function MyApplicationsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [replyText, setReplyText] = useState({});

  const appsQuery = useQuery({
    queryKey: ['users', 'me', 'applications'],
    queryFn: () => api.get('/users/me/applications'),
  });

  const withdrawMutation = useMutation({
    mutationFn: (id) => api.post(`/applications/${id}/withdraw`),
    onSuccess: () => {
      toast({ title: 'Application withdrawn', variant: 'info' });
      qc.invalidateQueries({ queryKey: ['users', 'me', 'applications'] });
    },
    onError: (err) =>
      toast({ title: 'Withdraw failed', description: err.message, variant: 'danger' }),
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, response }) =>
      api.post(`/applications/${id}/respond-clarification`, { response }),
    onSuccess: (_, vars) => {
      toast({ title: 'Clarification response sent', variant: 'success' });
      setReplyText((prev) => ({ ...prev, [vars.id]: '' }));
      qc.invalidateQueries({ queryKey: ['users', 'me', 'applications'] });
    },
    onError: (err) =>
      toast({ title: 'Response failed', description: err.message, variant: 'danger' }),
  });

  const apps = appsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
          My Challenge Applications
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Follow reviewer updates, answer clarification questions, or jump directly into accepted
          workspaces.
        </p>
      </div>

      {appsQuery.isLoading ? (
        <PageSkeleton cards={3} />
      ) : appsQuery.isError ? (
        <ErrorState message={appsQuery.error?.message || 'Unable to load applications.'} />
      ) : apps.length === 0 ? (
        <EmptyState
          title="No applications submitted yet"
          description="Find an active challenge that fits your skills and submit a clear proposal."
          action={
            <Button asChild>
              <Link to="/challenges">Explore Challenges</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {apps.map((app) => (
            <Card key={app.id}>
              <CardContent className="pt-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={statusToBadgeVariant(app.status)}>
                        {app.status?.replaceAll('_', ' ')}
                      </Badge>
                      <span className="text-xs text-[var(--text-muted)]">
                        Applied {formatDate(app.createdAt)}
                      </span>
                    </div>
                    <h2 className="mt-2 text-lg font-semibold text-[var(--text)]">
                      <Link
                        to={`/challenges/${app.challengeSlug}`}
                        className="hover:text-[var(--accent)]"
                      >
                        {app.challengeTitle}
                      </Link>
                    </h2>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {app.assignedWorkspaceId && (
                      <Button size="sm" asChild>
                        <Link to={`/workspaces/${app.assignedWorkspaceId}`}>Open Workspace</Link>
                      </Button>
                    )}
                    {[
                      'SUBMITTED',
                      'UNDER_REVIEW',
                      'SHORTLISTED',
                      'CLARIFICATION_REQUESTED',
                    ].includes(app.status) && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={withdrawMutation.isPending}
                        onClick={() => withdrawMutation.mutate(app.id)}
                      >
                        Withdraw
                      </Button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-[var(--text-muted)]">{app.proposedContribution}</p>

                {app.clarificationPrompt && (
                  <div className="rounded-[var(--radius-sm)] border border-[var(--warning)]/40 bg-[var(--surface-muted)] p-3.5 space-y-2">
                    <p className="text-xs font-semibold text-[var(--text)]">
                      Reviewer Clarification Question:
                    </p>
                    <p className="text-sm text-[var(--text)]">{app.clarificationPrompt}</p>
                    {app.clarificationResponse ? (
                      <p className="text-xs text-[var(--success)]">
                        Your response: {app.clarificationResponse}
                      </p>
                    ) : (
                      <div className="space-y-2 pt-1">
                        <Label htmlFor={`clar-${app.id}`} className="sr-only">
                          Your clarification response
                        </Label>
                        <Textarea
                          id={`clar-${app.id}`}
                          rows={2}
                          placeholder="Write your clarification response (min 5 characters)…"
                          value={replyText[app.id] || ''}
                          onChange={(e) =>
                            setReplyText((prev) => ({ ...prev, [app.id]: e.target.value }))
                          }
                        />
                        <Button
                          size="sm"
                          disabled={
                            (replyText[app.id] || '').trim().length < 5 || respondMutation.isPending
                          }
                          onClick={() =>
                            respondMutation.mutate({ id: app.id, response: replyText[app.id] })
                          }
                        >
                          Send Clarification Response
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {app.reviewNote && (
                  <p className="text-xs text-[var(--text-muted)]">
                    Reviewer note: <strong className="text-[var(--text)]">{app.reviewNote}</strong>
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
