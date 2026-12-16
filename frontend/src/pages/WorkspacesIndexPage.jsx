import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Building2, FolderKanban, KeyRound, MailCheck } from 'lucide-react';
import { api } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ProgressBar,
  ShowcaseBadge,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import { EmptyState, ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { formatDate, humanizeToken } from '@/lib/formatters';

export function WorkspacesIndexPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [inviteCode, setInviteCode] = useState('');

  const workspacesQuery = useQuery({
    queryKey: ['workspaces', 'mine'],
    queryFn: () => api.get('/users/me/workspaces'),
  });

  const teamInvitesQuery = useQuery({
    queryKey: ['invitations', 'team'],
    queryFn: () => api.get('/users/me/team-invitations'),
  });

  const orgInvitesQuery = useQuery({
    queryKey: ['invitations', 'organization'],
    queryFn: () => api.get('/users/me/organization-invitations'),
  });

  const joinByCodeMutation = useMutation({
    mutationFn: (code) => api.post(`/teams/join-by-code?code=${encodeURIComponent(code.trim())}`),
    onSuccess: () => {
      notify({ title: 'Joined team workspace', tone: 'success' });
      setInviteCode('');
      queryClient.invalidateQueries({ queryKey: ['workspaces', 'mine'] });
    },
    onError: (err) => {
      notify({ title: 'Invalid invite code', description: err.message, tone: 'danger' });
    },
  });

  const acceptTeamInviteMutation = useMutation({
    mutationFn: ({ teamId, invitationId }) =>
      api.post(`/teams/${teamId}/invitations/${invitationId}/accept`),
    onSuccess: () => {
      notify({ title: 'Team invitation accepted', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['invitations', 'team'] });
      queryClient.invalidateQueries({ queryKey: ['workspaces', 'mine'] });
    },
    onError: (err) => {
      notify({ title: 'Could not accept invitation', description: err.message, tone: 'danger' });
    },
  });

  const orgInviteActionMutation = useMutation({
    mutationFn: ({ invitationId, action }) =>
      api.post(`/organization-invitations/${invitationId}/${action}`),
    onSuccess: (_, vars) => {
      notify({
        title: vars.action === 'accept' ? 'Organization membership active' : 'Invitation declined',
        tone: 'info',
      });
      queryClient.invalidateQueries({ queryKey: ['invitations', 'organization'] });
      queryClient.invalidateQueries({ queryKey: ['organizations', 'mine'] });
    },
    onError: (err) => {
      notify({ title: 'Action failed', description: err.message, tone: 'danger' });
    },
  });

  if (workspacesQuery.isLoading) {
    return (
      <div className="synergia-container py-10">
        <PageSkeleton rows={3} />
      </div>
    );
  }

  if (workspacesQuery.isError) {
    return (
      <div className="synergia-container py-10">
        <ErrorState
          message={workspacesQuery.error?.message || 'Unable to load workspaces.'}
          onRetry={() => workspacesQuery.refetch()}
        />
      </div>
    );
  }

  const workspaces = workspacesQuery.data || [];
  const teamInvites = teamInvitesQuery.data || [];
  const orgInvites = orgInvitesQuery.data || [];

  return (
    <div className="synergia-container py-10 space-y-8">
      <header className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Team Workspaces &amp; Invitations
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Enter private execution workspaces, join an existing team by invite code, or respond to
            invitations.
          </p>
        </div>

        <form
          className="flex flex-col gap-2 sm:flex-row sm:items-center"
          onSubmit={(e) => {
            e.preventDefault();
            if (!inviteCode.trim()) return;
            joinByCodeMutation.mutate(inviteCode);
          }}
        >
          <div className="relative flex-1 sm:flex-none">
            <KeyRound
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="Team code (e.g. SYN-...)"
              aria-label="Team invite code"
              className="pl-8 font-mono uppercase w-full sm:w-56"
            />
          </div>
          <Button type="submit" size="sm" loading={joinByCodeMutation.isPending}>
            Join Team
          </Button>
        </form>
      </header>

      {teamInvites.length > 0 || orgInvites.length > 0 ? (
        <section className="grid gap-4 md:grid-cols-2">
          {teamInvites.map((inv) => (
            <Card key={inv.invitationId} className="p-5 space-y-3 border-[var(--accent-border)]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                  <MailCheck className="h-4 w-4" aria-hidden="true" />
                  Team Invitation
                </span>
                <Badge variant="outline">{humanizeToken(inv.intendedRole)}</Badge>
              </div>
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {inv.teamName}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {inv.challengeTitle} · Invited by {inv.inviterDisplayName}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                loading={acceptTeamInviteMutation.isPending}
                onClick={() =>
                  acceptTeamInviteMutation.mutate({
                    teamId: inv.teamId,
                    invitationId: inv.invitationId,
                  })
                }
              >
                Accept &amp; Enter Team
              </Button>
            </Card>
          ))}

          {orgInvites.map((inv) => (
            <Card key={inv.invitationId} className="p-5 space-y-3 border-[var(--accent-border)]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                  Organization Invitation
                </span>
                <Badge variant="outline">{humanizeToken(inv.intendedRole)}</Badge>
              </div>
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {inv.resourceName}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Invited by {inv.inviterDisplayName} · Expires {formatDate(inv.expiresAt)}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    orgInviteActionMutation.mutate({
                      invitationId: inv.invitationId,
                      action: 'accept',
                    })
                  }
                >
                  Accept Role
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    orgInviteActionMutation.mutate({
                      invitationId: inv.invitationId,
                      action: 'decline',
                    })
                  }
                >
                  Decline
                </Button>
              </div>
            </Card>
          ))}
        </section>
      ) : null}

      {workspaces.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
          title="No workspaces yet"
          description="Apply to an open challenge or enter a team invite code above to collaborate in a private workspace."
          action={
            <Button asChild>
              <Link to="/challenges">Browse Open Challenges</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {workspaces.map((ws) => (
            <Card
              key={ws.workspaceId}
              variant="interactive"
              className="flex flex-col justify-between"
            >
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={statusToBadgeVariant(ws.status)}>
                      {humanizeToken(ws.status)}
                    </Badge>
                    {ws.showcase ? <ShowcaseBadge kind="workspace" /> : null}
                  </div>
                  <Badge variant="outline">{humanizeToken(ws.myRole)}</Badge>
                </div>
                <CardTitle className="pt-2">{ws.title}</CardTitle>
                <p className="text-xs text-[var(--text-muted)]">
                  {ws.teamName} ·{' '}
                  <Link
                    to={`/challenges/${ws.challengeSlug}`}
                    className="hover:text-[var(--accent)] hover:underline"
                  >
                    {ws.challengeTitle}
                  </Link>
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-[var(--text-muted)] tnum">
                    <span>
                      {ws.openTaskCount} open task{ws.openTaskCount === 1 ? '' : 's'}
                    </span>
                    <span>{ws.overallProgressPercent}% complete</span>
                  </div>
                  <ProgressBar value={ws.overallProgressPercent} label={`${ws.title} progress`} />
                </div>

                {ws.nextMilestoneTitle ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Next milestone: <strong className="font-medium">{ws.nextMilestoneTitle}</strong>
                    {ws.nextMilestoneDueAt ? ` (${formatDate(ws.nextMilestoneDueAt)})` : ''}
                  </p>
                ) : null}

                <Button asChild size="sm" className="w-full">
                  <Link to={`/workspaces/${ws.workspaceId}`}>
                    Open Workspace
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
