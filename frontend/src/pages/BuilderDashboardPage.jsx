import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  ClipboardList,
  Compass,
  FolderKanban,
  MessageSquare,
} from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ProgressBar,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import { ConfirmDialog } from '@/components/ui/overlay';
import {
  EmptyState,
  ErrorState,
  InlineAlert,
  PageSkeleton,
  useToast,
} from '@/components/feedback/Feedback';
import { formatDate, humanizeToken } from '@/lib/formatters';

export function BuilderDashboardPage() {
  const { user } = useAuth();
  const dashboardQuery = useQuery({
    queryKey: ['builder', 'dashboard'],
    queryFn: () => api.get('/users/me/dashboard'),
  });

  const myOrgsQuery = useQuery({
    queryKey: ['organizations', 'mine'],
    queryFn: () => api.get('/users/me/organizations'),
  });

  if (dashboardQuery.isLoading) {
    return (
      <div className="synergia-container py-10">
        <PageSkeleton rows={4} />
      </div>
    );
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <div className="synergia-container py-10">
        <ErrorState
          message={dashboardQuery.error?.message || 'Unable to load dashboard.'}
          onRetry={() => dashboardQuery.refetch()}
        />
      </div>
    );
  }

  const d = dashboardQuery.data;
  const profile = d.profile;
  const completionPct = profile?.profileCompletion?.completionPercent || 0;
  const orgs = myOrgsQuery.data || [];
  const clarifyingApps = (d.applications || []).filter(
    (a) =>
      Boolean(a.clarificationPrompt) &&
      !a.clarificationResponse &&
      !['ACCEPTED', 'REJECTED', 'WITHDRAWN'].includes(a.status)
  );
  const blockedOrUrgentTasks = (d.assignedTasks || []).filter(
    (t) => t.status === 'BLOCKED' || t.priority === 'URGENT' || t.priority === 'HIGH'
  );

  return (
    <div className="synergia-container py-10 space-y-8">
      {/* Header Bar */}
      <header className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar
            size="lg"
            src={profile?.avatarUrl}
            name={profile?.displayName || user?.displayName}
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                {profile?.displayName || user?.displayName}
              </h1>
              {profile?.availability ? (
                <Badge variant={statusToBadgeVariant(profile.availability)}>
                  {humanizeToken(profile.availability)}
                </Badge>
              ) : null}
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              {profile?.headline ||
                'Add a short summary of what you enjoy doing so teams can spot a good fit.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/settings/profile">Profile Settings</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/challenges">Browse Challenges</Link>
          </Button>
        </div>
      </header>

      {!d.workspaces?.length && !d.applications?.length && orgs.length === 0 ? (
        <Card className="p-6 space-y-4 border-[var(--accent-border)] bg-[var(--accent-soft)]/30">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Welcome! What would you like to do first?
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Pick one starting point. You can always switch or do both later.
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <Link
              to="/challenges"
              className="rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
            >
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                1. Help solve a problem
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Browse open projects and apply with what you know and the hours you have.
              </p>
            </Link>
            <Link
              to="/organizations/new"
              className="rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
            >
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                2. Post a problem for your group
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Set up an organization page and invite builders to help solve a real issue.
              </p>
            </Link>
            <Link
              to="/settings/profile"
              className="rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
            >
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                3. Share your skills &amp; hours
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Fill in a quick profile so relevant challenges find you automatically.
              </p>
            </Link>
          </div>
        </Card>
      ) : null}

      {/* Priority Attention Queue */}
      {clarifyingApps.length > 0 ||
      blockedOrUrgentTasks.length > 0 ||
      d.unreadNotifications > 0 ||
      completionPct < 100 ? (
        <section aria-label="Needs your attention" className="grid gap-3 md:grid-cols-2">
          {clarifyingApps.map((app) => (
            <InlineAlert
              key={app.id}
              tone="warning"
              title={`Clarification requested on "${app.challengeTitle}"`}
              description={app.clarificationPrompt}
              action={
                <Button asChild size="xs">
                  <Link to="/applications">Reply</Link>
                </Button>
              }
            />
          ))}

          {blockedOrUrgentTasks.slice(0, 2).map((task) => (
            <InlineAlert
              key={task.id}
              tone="danger"
              title={`${humanizeToken(task.status === 'BLOCKED' ? 'BLOCKED' : task.priority)} task: ${task.title}`}
              description={
                task.dueAt
                  ? `Due ${formatDate(task.dueAt)}${task.milestoneTitle ? ` · ${task.milestoneTitle}` : ''}`
                  : task.milestoneTitle || 'Needs attention in your workspace.'
              }
              action={
                <Button asChild size="xs" variant="outline">
                  <Link to={`/workspaces/${task.workspaceId}?tab=plan`}>Open Task</Link>
                </Button>
              }
            />
          ))}

          {d.unreadNotifications > 0 ? (
            <InlineAlert
              tone="info"
              title={`${d.unreadNotifications} unread notification${d.unreadNotifications === 1 ? '' : 's'}`}
              description="Workspace updates, clarification requests, and review activity."
              action={
                <Button asChild size="xs" variant="outline">
                  <Link to="/notifications">
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    Open Inbox
                  </Link>
                </Button>
              }
            />
          ) : null}

          {completionPct < 100 ? (
            <Card className="p-4 flex flex-col justify-between gap-2 md:col-span-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-primary)]">
                  Builder profile completion
                </span>
                <span className="font-mono font-semibold text-[var(--accent)] tnum">
                  {completionPct}%
                </span>
              </div>
              <ProgressBar value={completionPct} label="Profile completion" />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <span>
                  Adding verified skills and weekly hours improves challenge matching accuracy.
                </span>
                <Link
                  to="/settings/profile"
                  className="font-medium text-[var(--accent)] hover:underline"
                >
                  Finish setup
                </Link>
              </div>
            </Card>
          ) : null}
        </section>
      ) : null}

      {/* Main Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Active Workspaces + Assigned Tasks */}
        <div className="lg:col-span-7 space-y-6">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  Active Workspaces
                </h2>
              </div>
              <Link
                to="/workspaces"
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                View all ({d.workspaces?.length || 0})
              </Link>
            </div>

            {d.workspaces?.length ? (
              <div className="space-y-3">
                {d.workspaces.map((ws) => (
                  <Card key={ws.workspaceId} variant="interactive" className="p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Badge variant={statusToBadgeVariant(ws.status)}>
                            {humanizeToken(ws.status)}
                          </Badge>
                          <Badge variant="outline">{humanizeToken(ws.myRole)}</Badge>
                        </div>
                        <h3 className="text-base font-semibold text-[var(--text-primary)] pt-1">
                          {ws.title}
                        </h3>
                        <p className="text-xs text-[var(--text-muted)]">
                          {ws.teamName} · {ws.challengeTitle}
                        </p>
                      </div>
                      <Button asChild size="sm">
                        <Link to={`/workspaces/${ws.workspaceId}`}>Open Workspace</Link>
                      </Button>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-[var(--text-muted)] tnum">
                        <span>
                          {ws.openTaskCount} open task{ws.openTaskCount === 1 ? '' : 's'}
                        </span>
                        <span>{ws.overallProgressPercent}% milestone progress</span>
                      </div>
                      <ProgressBar value={ws.overallProgressPercent} label={ws.title} />
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No active workspaces yet"
                description="Once an organization accepts your application or you join a team via invite code, your workspace appears here."
                action={
                  <Button asChild size="sm" variant="outline">
                    <Link to="/challenges">Browse Challenges</Link>
                  </Button>
                }
              />
            )}
          </section>

          {/* Assigned Tasks */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">Assigned Tasks</h2>
            </div>

            {d.assignedTasks?.length ? (
              <Card>
                <div className="divide-y divide-[var(--border-hairline)]">
                  {d.assignedTasks.slice(0, 6).map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <Link
                          to={`/workspaces/${t.workspaceId}?tab=plan`}
                          className="font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                        >
                          {t.title}
                        </Link>
                        <p className="text-xs text-[var(--text-muted)]">
                          {t.milestoneTitle || 'Unassigned milestone'}
                          {t.dueAt ? ` · Due ${formatDate(t.dueAt)}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={statusToBadgeVariant(t.priority)}>
                          {humanizeToken(t.priority)}
                        </Badge>
                        <Badge variant={statusToBadgeVariant(t.status)}>
                          {humanizeToken(t.status)}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                No open tasks currently assigned to you.{' '}
                <Link to="/workspaces" className="font-medium text-[var(--accent)] hover:underline">
                  Open workspaces
                </Link>
                .
              </p>
            )}
          </section>
        </div>

        {/* Right Rail: Applications, Organizations, Recommendations */}
        <div className="lg:col-span-5 space-y-6">
          {/* Applications Summary */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <CardTitle>Recent Applications</CardTitle>
              </div>
              <Link
                to="/applications"
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                Manage ({d.applications?.length || 0})
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {d.applications?.length ? (
                d.applications.slice(0, 4).map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5 last:border-b-0 last:pb-0 text-xs"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/challenges/${app.challengeSlug}`}
                        className="block truncate font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                      >
                        {app.challengeTitle}
                      </Link>
                      <span className="text-[var(--text-muted)]">{formatDate(app.createdAt)}</span>
                    </div>
                    <Badge variant={statusToBadgeVariant(app.status)}>
                      {humanizeToken(app.status)}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  No challenge applications submitted yet.{' '}
                  <Link
                    to="/challenges"
                    className="font-medium text-[var(--accent)] hover:underline"
                  >
                    Explore open challenges
                  </Link>
                  .
                </p>
              )}
            </CardContent>
          </Card>

          {/* Organizations Console Shortcuts */}
          {orgs.length > 0 ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <CardTitle>Your Organizations</CardTitle>
                </div>
                <Link
                  to="/organizations/new"
                  className="text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  New Org
                </Link>
              </CardHeader>
              <CardContent className="space-y-2">
                {orgs.map((o) => (
                  <Link
                    key={o.organizationId}
                    to={`/org/${o.slug}`}
                    className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--border-hairline)] px-3 py-2 text-xs hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="font-medium text-[var(--text-primary)]">{o.name}</span>
                    <Badge variant="outline">{humanizeToken(o.myRole)}</Badge>
                  </Link>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {/* Deterministic Challenge Recommendations */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <CardTitle>Recommended Challenges</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {profile?.matchingOptOut ? (
                <p className="text-xs text-[var(--text-muted)]">
                  Challenge matching is paused per your privacy preferences. Enable it in{' '}
                  <Link to="/settings/profile" className="text-[var(--accent)] hover:underline">
                    Profile Settings
                  </Link>
                  .
                </p>
              ) : d.recommendations?.length ? (
                d.recommendations.slice(0, 4).map((rec) => (
                  <div
                    key={rec.challengeId}
                    className="rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/challenges/${rec.slug}`}
                        className="text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                      >
                        {rec.title}
                      </Link>
                      <Badge variant="accent" className="tnum">
                        {rec.matchScore} pts
                      </Badge>
                    </div>
                    {rec.reasons?.length ? (
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {rec.reasons.slice(0, 2).join(' · ')}
                      </p>
                    ) : null}
                  </div>
                ))
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  <Link
                    to="/settings/profile"
                    className="font-medium text-[var(--accent)] hover:underline"
                  >
                    Add a few skills to your profile
                  </Link>{' '}
                  to see matching projects here.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function ApplicationsPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [responses, setResponses] = useState({});
  const [withdrawTarget, setWithdrawTarget] = useState(null);

  const appsQuery = useQuery({
    queryKey: ['applications', 'mine'],
    queryFn: () => api.get('/users/me/applications'),
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, response }) =>
      api.post(`/applications/${id}/respond-clarification`, { response }),
    onSuccess: () => {
      notify({ title: 'Clarification sent', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['applications', 'mine'] });
      queryClient.invalidateQueries({ queryKey: ['builder', 'dashboard'] });
    },
    onError: (err) => {
      notify({ title: 'Could not send response', description: err.message, tone: 'danger' });
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: (id) => api.post(`/applications/${id}/withdraw`),
    onSuccess: () => {
      notify({ title: 'Application withdrawn', tone: 'info' });
      setWithdrawTarget(null);
      queryClient.invalidateQueries({ queryKey: ['applications', 'mine'] });
    },
    onError: (err) => {
      notify({ title: 'Withdrawal failed', description: err.message, tone: 'danger' });
    },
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
        <ErrorState
          message={appsQuery.error?.message || 'Unable to load applications.'}
          onRetry={() => appsQuery.refetch()}
        />
      </div>
    );
  }

  const apps = appsQuery.data || [];

  return (
    <div className="synergia-container py-10 space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-hairline)] pb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            My Challenge Applications
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Track status progression, respond to organization clarification prompts, and enter
            assigned workspaces.
          </p>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link to="/challenges">Browse Challenges</Link>
        </Button>
      </header>

      {apps.length === 0 ? (
        <EmptyState
          title="No applications submitted yet"
          description="Browse open challenges to submit your motivation, proposed engineering contribution, and availability."
          action={
            <Button asChild>
              <Link to="/challenges">Browse Challenges</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {apps.map((app) => {
            const canWithdraw = [
              'SUBMITTED',
              'UNDER_REVIEW',
              'SHORTLISTED',
              'CLARIFICATION_REQUESTED',
            ].includes(app.status);
            return (
              <Card key={app.id} className="p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={statusToBadgeVariant(app.status)}>
                        {humanizeToken(app.status)}
                      </Badge>
                      {app.clarificationPrompt &&
                      !app.clarificationResponse &&
                      !['ACCEPTED', 'REJECTED', 'WITHDRAWN'].includes(app.status) ? (
                        <Badge variant="warning">Question Asked</Badge>
                      ) : null}
                      <span className="text-xs text-[var(--text-muted)]">
                        Submitted {formatDate(app.createdAt)}
                      </span>
                    </div>
                    <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                      <Link
                        to={`/challenges/${app.challengeSlug}`}
                        className="hover:text-[var(--accent)]"
                      >
                        {app.challengeTitle}
                      </Link>
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {app.assignedWorkspaceId ? (
                      <Button asChild size="sm">
                        <Link to={`/workspaces/${app.assignedWorkspaceId}`}>
                          Open Workspace
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    ) : null}
                    {canWithdraw ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setWithdrawTarget(app)}
                      >
                        Withdraw
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2 text-xs text-[var(--text-secondary)]">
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

                {app.clarificationPrompt ? (
                  <div className="rounded-[var(--radius-md)] border border-[var(--warning-border)] bg-[var(--warning-soft)] p-4 space-y-3">
                    <div className="flex items-start gap-2">
                      <MessageSquare
                        className="h-4 w-4 mt-0.5 text-[var(--warning)] shrink-0"
                        aria-hidden="true"
                      />
                      <div className="space-y-1 text-xs">
                        <p className="font-semibold text-[var(--text-primary)]">
                          Clarification Prompt from Reviewer
                        </p>
                        <p className="text-[var(--text-secondary)]">{app.clarificationPrompt}</p>
                      </div>
                    </div>

                    {app.clarificationResponse ? (
                      <div className="rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs">
                        <span className="font-semibold text-[var(--text-primary)]">
                          Your reply:{' '}
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          {app.clarificationResponse}
                        </span>
                      </div>
                    ) : (
                      <form
                        className="flex flex-col gap-2 sm:flex-row"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const val = (responses[app.id] || '').trim();
                          if (val.length < 5) return;
                          respondMutation.mutate({ id: app.id, response: val });
                        }}
                      >
                        <Input
                          value={responses[app.id] || ''}
                          onChange={(e) =>
                            setResponses((prev) => ({ ...prev, [app.id]: e.target.value }))
                          }
                          placeholder="Enter clarification response..."
                          aria-label="Clarification response"
                          minLength={5}
                          required
                        />
                        <Button type="submit" size="sm" loading={respondMutation.isPending}>
                          Send Clarification Response
                        </Button>
                      </form>
                    )}
                  </div>
                ) : null}

                {app.reviewNote ? (
                  <div className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs">
                    <AlertCircle
                      className="h-3.5 w-3.5 mt-0.5 text-[var(--text-muted)] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-[var(--text-secondary)]">
                      <strong className="text-[var(--text-primary)]">Reviewer note:</strong>{' '}
                      {app.reviewNote}
                    </span>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        onOpenChange={(open) => {
          if (!open) setWithdrawTarget(null);
        }}
        title="Withdraw application?"
        description={`Withdraw your application for "${withdrawTarget?.challengeTitle}"? Reviewers will see your application was withdrawn.`}
        confirmLabel="Confirm Withdrawal"
        loading={withdrawMutation.isPending}
        onConfirm={() => {
          if (withdrawTarget) withdrawMutation.mutate(withdrawTarget.id);
        }}
      />
    </div>
  );
}
