import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Client } from '@stomp/stompjs';
import { Activity, ArrowLeft, Copy, Radio, UserPlus, Users } from 'lucide-react';
import { api } from '@/lib/api/client';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/overlay';
import { ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { PlanTab } from '@/components/workspace/PlanTab';
import {
  DecisionsTab,
  DiscussionTab,
  FilesTab,
  ResearchTab,
} from '@/components/workspace/KnowledgeAndFilesTabs';
import {
  DeliverablesTab,
  EvaluationTab,
  ImpactTab,
} from '@/components/workspace/DeliveryAndImpactTabs';

export function WorkspacePage() {
  const { workspaceId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
  const qc = useQueryClient();
  const { toast } = useToast();

  const [wsLive, setWsLive] = useState(false);
  const [inviteIdentifier, setInviteIdentifier] = useState('');
  const [inviteRole, setInviteRole] = useState('CONTRIBUTOR');

  const overviewQuery = useQuery({
    queryKey: ['workspaces', workspaceId],
    queryFn: () => api.get(`/workspaces/${workspaceId}`),
  });

  const activityQuery = useQuery({
    queryKey: ['workspaces', workspaceId, 'activity'],
    queryFn: () => api.get(`/workspaces/${workspaceId}/activity`),
    enabled: Boolean(overviewQuery.data?.id),
  });

  // Real-time STOMP updates using short-lived WS ticket
  useEffect(() => {
    if (!overviewQuery.data?.id) return undefined;
    let stompClient = null;
    let cancelled = false;

    (async () => {
      try {
        const res = await api.post('/auth/ws-ticket');
        if (cancelled || !res?.ticket) return;

        const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const defaultWsUrl = window.location.hostname.endsWith('.vercel.app')
          ? 'wss://synergia-api.onrender.com/ws'
          : `${wsProto}//${window.location.host}/ws`;
        const brokerURL = import.meta.env.VITE_WS_URL || defaultWsUrl;

        stompClient = new Client({
          brokerURL,
          connectHeaders: { 'X-WS-Ticket': res.ticket },
          reconnectDelay: 0,
          onConnect: () => {
            if (!cancelled) setWsLive(true);
            stompClient.subscribe(`/topic/workspaces/${workspaceId}`, () => {
              qc.invalidateQueries({ queryKey: ['workspaces', workspaceId] });
            });
          },
          onWebSocketClose: () => {
            if (!cancelled) setWsLive(false);
          },
        });
        stompClient.activate();
      } catch {
        // Fallback polling continues normally if WS upgrade is unavailable
      }
    })();

    return () => {
      cancelled = true;
      setWsLive(false);
      if (stompClient) stompClient.deactivate();
    };
  }, [overviewQuery.data?.id, workspaceId, qc]);

  const inviteMemberMutation = useMutation({
    mutationFn: () =>
      api.post(`/teams/${overviewQuery.data.team.id}/invitations`, {
        identifier: inviteIdentifier.trim(),
        role: inviteRole,
        responsibilities: 'Workspace collaborator',
      }),
    onSuccess: () => {
      toast({ title: 'Team invitation sent', variant: 'success' });
      setInviteIdentifier('');
    },
    onError: (err) =>
      toast({ title: 'Invite failed', description: err.message, variant: 'danger' }),
  });

  const handleTabChange = (val) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', val);
    setSearchParams(next, { replace: true });
  };

  if (overviewQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <PageSkeleton cards={4} />
      </div>
    );
  }

  if (overviewQuery.isError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ErrorState
          message={
            overviewQuery.error?.message ||
            'You do not have permission to view this private workspace.'
          }
          onRetry={() => overviewQuery.refetch()}
        />
      </div>
    );
  }

  const ws = overviewQuery.data;
  const members = ws.team?.activeMembers ?? [];
  const activity = activityQuery.data ?? [];
  const canInviteTeam = ws.workspaceRole === 'TEAM_LEAD';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Link
          to="/workspaces"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" /> All Workspaces
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusToBadgeVariant(ws.status)}>{ws.status}</Badge>
              <Badge variant="accent">Role: {ws.workspaceRole?.replaceAll('_', ' ')}</Badge>
              {wsLive && (
                <Badge variant="success" className="gap-1">
                  <Radio className="h-3 w-3" /> Live Sync
                </Badge>
              )}
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text)]">
              {ws.title}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Challenge:{' '}
              <Link
                to={`/challenges/${ws.challengeSlug}`}
                className="font-medium text-[var(--accent)] hover:underline"
              >
                {ws.challengeTitle}
              </Link>
              {ws.challengeDueAt && ` · Due ${formatDate(ws.challengeDueAt)}`}
            </p>
          </div>

          <div className="w-full sm:w-64 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Overall Progress</span>
              <strong className="text-[var(--accent)]">{ws.overallProgressPercent}%</strong>
            </div>
            <div className="mt-1.5 h-2 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent)]"
                style={{ width: `${ws.overallProgressPercent}%` }}
              />
            </div>
            <p className="mt-2 text-[var(--text-muted)]">
              {ws.doneTasks}/{ws.totalActiveTasks} tasks done · {ws.blockedTasks} blocked
            </p>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="plan">Plan &amp; Tasks</TabsTrigger>
          <TabsTrigger value="discussion">Discussion</TabsTrigger>
          <TabsTrigger value="research">Research</TabsTrigger>
          <TabsTrigger value="decisions">Decisions</TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
          <TabsTrigger value="deliverables">Deliverables</TabsTrigger>
          <TabsTrigger value="evaluation">Evaluation</TabsTrigger>
          <TabsTrigger value="impact">Impact &amp; Solution</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Challenge Execution Scope</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <div>
                    <h3 className="font-semibold text-[var(--text)]">Problem Statement</h3>
                    <p className="mt-1 text-[var(--text-muted)] whitespace-pre-line">
                      {ws.problemStatement}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-[var(--text)]">Expected Deliverables</h3>
                    <p className="mt-1 text-[var(--text-muted)] whitespace-pre-line">
                      {ws.expectedDeliverables}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Activity className="h-4 w-4 text-[var(--accent)]" /> Recent Workspace Activity
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs">
                  {!activity.length ? (
                    <p className="text-sm text-[var(--text-muted)]">No activity events yet.</p>
                  ) : (
                    activity.map((ev, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2 last:border-none"
                      >
                        <div>
                          <Badge variant="outline" className="mr-2">
                            {ev.kind}
                          </Badge>
                          <span className="font-medium text-[var(--text)]">{ev.title}</span>
                          {ev.actorDisplayName && (
                            <span className="text-[var(--text-muted)]">
                              {' '}
                              — {ev.actorDisplayName}
                            </span>
                          )}
                        </div>
                        <span className="text-[var(--text-muted)] shrink-0">
                          {formatDate(ev.timestamp, { includeTime: true })}
                        </span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Users className="h-4 w-4 text-[var(--accent)]" /> Team: {ws.team?.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {ws.team?.inviteCode && canInviteTeam && (
                    <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs">
                      <span>
                        Invite code:{' '}
                        <strong className="font-mono text-[var(--text)]">
                          {ws.team.inviteCode}
                        </strong>
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          navigator.clipboard.writeText(ws.team.inviteCode);
                          toast({ title: 'Invite code copied', variant: 'success' });
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {members.map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-2 text-xs">
                        <div>
                          <Link
                            to={`/builders/${m.username}`}
                            className="font-semibold text-[var(--text)] hover:text-[var(--accent)]"
                          >
                            {m.displayName}
                          </Link>
                          <p className="text-[var(--text-muted)]">{m.responsibilities || m.role}</p>
                        </div>
                        <Badge variant="outline">{m.role}</Badge>
                      </div>
                    ))}
                  </div>

                  {canInviteTeam && (
                    <form
                      className="space-y-2 border-t border-[var(--border)] pt-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (inviteIdentifier.trim()) inviteMemberMutation.mutate();
                      }}
                    >
                      <Label className="flex items-center gap-1 text-xs">
                        <UserPlus className="h-3.5 w-3.5" /> Invite Collaborator
                      </Label>
                      <Input
                        placeholder="Email or username"
                        value={inviteIdentifier}
                        onChange={(e) => setInviteIdentifier(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <Select value={inviteRole} onValueChange={setInviteRole}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="CONTRIBUTOR">Contributor</SelectItem>
                            <SelectItem value="MENTOR">Mentor</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          size="sm"
                          type="submit"
                          disabled={!inviteIdentifier.trim() || inviteMemberMutation.isPending}
                        >
                          Send Invite
                        </Button>
                      </div>
                    </form>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="plan">
          <PlanTab
            workspaceId={workspaceId}
            milestones={ws.milestones ?? []}
            members={members}
            canWrite={ws.canWriteCollaboration}
          />
        </TabsContent>

        <TabsContent value="discussion">
          <DiscussionTab workspaceId={workspaceId} canWrite={ws.canWriteCollaboration} />
        </TabsContent>

        <TabsContent value="research">
          <ResearchTab workspaceId={workspaceId} canWrite={ws.canWriteCollaboration} />
        </TabsContent>

        <TabsContent value="decisions">
          <DecisionsTab workspaceId={workspaceId} canWrite={ws.canWriteCollaboration} />
        </TabsContent>

        <TabsContent value="files">
          <FilesTab workspaceId={workspaceId} canWrite={ws.canWriteCollaboration} />
        </TabsContent>

        <TabsContent value="deliverables">
          <DeliverablesTab workspaceId={workspaceId} canSubmit={ws.canSubmitDeliverables} />
        </TabsContent>

        <TabsContent value="evaluation">
          <EvaluationTab
            workspaceId={workspaceId}
            challengeId={ws.challengeId}
            isOrgManager={ws.isOrgManager}
            isEvaluator={ws.isEvaluator}
          />
        </TabsContent>

        <TabsContent value="impact">
          <ImpactTab
            workspaceId={workspaceId}
            canWrite={ws.canWriteCollaboration}
            isOrgManager={ws.isOrgManager}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
