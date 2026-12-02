import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, FolderKanban, KeyRound, Plus, Users } from 'lucide-react';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/overlay';
import { EmptyState, ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';

export function WorkspacesIndexPage() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const [inviteCode, setInviteCode] = useState('');
  const [createTeamOpen, setCreateTeamOpen] = useState(false);
  const [newTeamChallengeId, setNewTeamChallengeId] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamDesc, setNewTeamDesc] = useState('');

  const workspacesQuery = useQuery({
    queryKey: ['users', 'me', 'workspaces'],
    queryFn: () => api.get('/users/me/workspaces'),
  });

  const teamInvitesQuery = useQuery({
    queryKey: ['users', 'me', 'team-invitations'],
    queryFn: () => api.get('/users/me/team-invitations'),
  });

  const orgInvitesQuery = useQuery({
    queryKey: ['users', 'me', 'org-invitations'],
    queryFn: () => api.get('/users/me/organization-invitations'),
  });

  const appsQuery = useQuery({
    queryKey: ['users', 'me', 'applications'],
    queryFn: () => api.get('/users/me/applications'),
  });

  const joinByCodeMutation = useMutation({
    mutationFn: () => api.post(`/teams/join-by-code?code=${encodeURIComponent(inviteCode.trim())}`),
    onSuccess: (team) => {
      toast({ title: `Joined team ${team.name}`, variant: 'success' });
      setInviteCode('');
      qc.invalidateQueries({ queryKey: ['users', 'me', 'workspaces'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) =>
      toast({ title: 'Could not join team', description: err.message, variant: 'danger' }),
  });

  const acceptTeamInviteMutation = useMutation({
    mutationFn: ({ teamId, invitationId }) =>
      api.post(`/teams/${teamId}/invitations/${invitationId}/accept`),
    onSuccess: () => {
      toast({ title: 'Joined team', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['users', 'me', 'team-invitations'] });
      qc.invalidateQueries({ queryKey: ['users', 'me', 'workspaces'] });
    },
    onError: (err) =>
      toast({ title: 'Accept failed', description: err.message, variant: 'danger' }),
  });

  const respondOrgInviteMutation = useMutation({
    mutationFn: ({ invitationId, accept }) =>
      api.post(`/organization-invitations/${invitationId}/${accept ? 'accept' : 'decline'}`),
    onSuccess: () => {
      toast({ title: 'Organization invitation updated', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['users', 'me', 'org-invitations'] });
      qc.invalidateQueries({ queryKey: ['users', 'me', 'organizations'] });
    },
    onError: (err) =>
      toast({ title: 'Invitation failed', description: err.message, variant: 'danger' }),
  });

  const createTeamMutation = useMutation({
    mutationFn: () =>
      api.post('/teams', {
        challengeId: newTeamChallengeId,
        name: newTeamName,
        description: newTeamDesc,
      }),
    onSuccess: () => {
      toast({ title: 'Team & workspace created', variant: 'success' });
      setCreateTeamOpen(false);
      setNewTeamName('');
      setNewTeamDesc('');
      qc.invalidateQueries({ queryKey: ['users', 'me', 'workspaces'] });
    },
    onError: (err) =>
      toast({ title: 'Could not create team', description: err.message, variant: 'danger' }),
  });

  const acceptedChallenges = (appsQuery.data ?? []).filter((a) => a.status === 'ACCEPTED');
  const workspaces = workspacesQuery.data ?? [];
  const teamInvites = teamInvitesQuery.data ?? [];
  const orgInvites = orgInvitesQuery.data ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
            Team Workspaces &amp; Invitations
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Coordinate inside your private challenge workspaces, join teams by code, or accept
            invitations.
          </p>
        </div>

        <Dialog open={createTeamOpen} onOpenChange={setCreateTeamOpen}>
          <DialogTrigger asChild>
            <Button disabled={acceptedChallenges.length === 0}>
              <Plus className="h-4 w-4" /> Create Team
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Form a Challenge Team</DialogTitle>
            </DialogHeader>
            <div className="mt-3 space-y-4">
              <div>
                <Label>Accepted Challenge</Label>
                <Select value={newTeamChallengeId} onValueChange={setNewTeamChallengeId}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Choose accepted challenge" />
                  </SelectTrigger>
                  <SelectContent>
                    {acceptedChallenges.map((a) => (
                      <SelectItem key={a.challengeId} value={a.challengeId}>
                        {a.challengeTitle}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="new-team-name">Team Name</Label>
                <Input
                  id="new-team-name"
                  className="mt-1"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="new-team-desc">Team Focus</Label>
                <Textarea
                  id="new-team-desc"
                  rows={3}
                  className="mt-1"
                  value={newTeamDesc}
                  onChange={(e) => setNewTeamDesc(e.target.value)}
                />
              </div>
              <Button
                className="w-full"
                disabled={
                  !newTeamChallengeId ||
                  newTeamName.trim().length < 2 ||
                  createTeamMutation.isPending
                }
                onClick={() => createTeamMutation.mutate()}
              >
                Create Team &amp; Workspace
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-4 w-4 text-[var(--accent)]" /> Join a Team with Invite Code
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (inviteCode.trim()) joinByCodeMutation.mutate();
            }}
          >
            <Input
              aria-label="Team invite code"
              placeholder="Paste invite code (e.g. SYN-CIVIC01)"
              className="max-w-xs font-mono"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
            />
            <Button type="submit" disabled={!inviteCode.trim() || joinByCodeMutation.isPending}>
              {joinByCodeMutation.isPending ? 'Joining…' : 'Join Team'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {(teamInvites.length > 0 || orgInvites.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {teamInvites.map((inv) => (
            <Card key={inv.invitationId} className="border-[var(--accent)]/50">
              <CardContent className="pt-5 flex items-center justify-between gap-3">
                <div>
                  <Badge variant="accent">Team Invitation</Badge>
                  <p className="mt-1.5 font-semibold text-sm text-[var(--text)]">{inv.teamName}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {inv.challengeTitle} · Role: {inv.intendedRole} · Invited by{' '}
                    {inv.inviterDisplayName}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() =>
                    acceptTeamInviteMutation.mutate({
                      teamId: inv.teamId,
                      invitationId: inv.invitationId,
                    })
                  }
                >
                  Accept
                </Button>
              </CardContent>
            </Card>
          ))}

          {orgInvites.map((inv) => (
            <Card key={inv.invitationId} className="border-[var(--accent)]/50">
              <CardContent className="pt-5 flex items-center justify-between gap-3">
                <div>
                  <Badge variant="accent">Organization Invitation</Badge>
                  <p className="mt-1.5 font-semibold text-sm text-[var(--text)]">
                    {inv.resourceName}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">Role: {inv.intendedRole}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() =>
                      respondOrgInviteMutation.mutate({
                        invitationId: inv.invitationId,
                        accept: true,
                      })
                    }
                  >
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      respondOrgInviteMutation.mutate({
                        invitationId: inv.invitationId,
                        accept: false,
                      })
                    }
                  >
                    Decline
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {workspacesQuery.isLoading ? (
        <PageSkeleton cards={3} />
      ) : workspacesQuery.isError ? (
        <ErrorState message={workspacesQuery.error?.message || 'Unable to load workspaces.'} />
      ) : workspaces.length === 0 ? (
        <EmptyState
          title="No active workspaces"
          description="When an organization accepts your application or you join a team, your workspace appears here."
          action={
            <Button asChild>
              <Link to="/challenges">Explore Challenges</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {workspaces.map((ws) => (
            <Card key={ws.workspaceId} className="flex flex-col justify-between">
              <CardContent className="pt-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={statusToBadgeVariant(ws.status)}>{ws.status}</Badge>
                  <span className="text-xs font-semibold text-[var(--accent)]">
                    {ws.overallProgressPercent}% complete
                  </span>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[var(--text)] flex items-center gap-2">
                    <FolderKanban className="h-4 w-4 text-[var(--accent)] shrink-0" />
                    <Link
                      to={`/workspaces/${ws.workspaceId}`}
                      className="hover:text-[var(--accent)]"
                    >
                      {ws.title}
                    </Link>
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">{ws.challengeTitle}</p>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)] transition-all"
                    style={{ width: `${Math.min(100, ws.overallProgressPercent || 0)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> {ws.teamName} (
                    {ws.myRole?.replaceAll('_', ' ')})
                  </span>
                  <span>Updated {formatDate(ws.updatedAt)}</span>
                </div>
                <Button className="w-full" size="sm" asChild>
                  <Link to={`/workspaces/${ws.workspaceId}`}>
                    Open Workspace <ArrowRight className="h-3.5 w-3.5" />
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
