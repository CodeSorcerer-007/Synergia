import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Client } from '@stomp/stompjs';
import {
  Activity,
  ArrowLeft,
  Award,
  Check,
  Copy,
  FileText,
  FolderKanban,
  MessageSquare,
  PackageCheck,
  Radio,
  Scale,
  UserPlus,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { FormField, Input, SelectNative } from '@/components/ui/input';
import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ProgressBar,
  ShowcaseBadge,
  ShowcaseNotice,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/overlay';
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
import { formatDate, formatDateTime, humanizeToken } from '@/lib/formatters';
import { resolveWsBrokerUrl } from '@/lib/utils';

export function WorkspacePage() {
  const { workspaceId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const [wsConnected, setWsConnected] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [inviteIdent, setInviteIdent] = useState('');
  const [inviteRole, setInviteRole] = useState('CONTRIBUTOR');
  const stompRef = useRef(null);

  const overviewQuery = useQuery({
    queryKey: ['workspace', workspaceId],
    queryFn: () => api.get(`/workspaces/${workspaceId}`),
  });

  const activityQuery = useQuery({
    queryKey: ['workspace', workspaceId, 'activity'],
    queryFn: () => api.get(`/workspaces/${workspaceId}/activity`),
    enabled: activeTab === 'overview',
  });

  const challengeQuery = useQuery({
    queryKey: ['challenge', overviewQuery.data?.challengeId],
    queryFn: () => api.get(`/challenges/${overviewQuery.data.challengeId}`),
    enabled: Boolean(overviewQuery.data?.challengeId),
  });

  const wsReady = Boolean(overviewQuery.data?.id);

  useEffect(() => {
    if (!wsReady) {
      return undefined;
    }
    let active = true;
    let retryTimer = null;
    let retryAttempt = 0;
    const brokerUrl = resolveWsBrokerUrl();

    const client = new Client({
      brokerURL: brokerUrl,
      reconnectDelay: 5000,
      beforeConnect: async () => {
        try {
          const res = await api.post('/auth/ws-ticket');
          if (!active || !res?.ticket) {
            void client.deactivate();
            return;
          }
          client.connectHeaders = { 'X-WS-Ticket': res.ticket };
        } catch {
          if (active) setWsConnected(false);
          void client.deactivate();
          if (active && !retryTimer && retryAttempt < 6) {
            const delayMs = Math.min(60_000, 3_000 * 2 ** Math.min(retryAttempt, 4));
            retryAttempt += 1;
            retryTimer = window.setTimeout(() => {
              retryTimer = null;
              if (active) client.activate();
            }, delayMs);
          }
        }
      },
      onConnect: () => {
        if (!active) return;
        retryAttempt = 0;
        setWsConnected(true);
        client.subscribe(`/topic/workspaces/${workspaceId}`, () => {
          queryClient.invalidateQueries({ queryKey: ['workspace', workspaceId] });
          queryClient.invalidateQueries({ queryKey: ['workspace-tasks', workspaceId] });
          queryClient.invalidateQueries({ queryKey: ['workspace-milestones', workspaceId] });
          queryClient.invalidateQueries({ queryKey: ['workspace-discussions', workspaceId] });
          queryClient.invalidateQueries({ queryKey: ['workspace-submissions', workspaceId] });
        });
      },
      onDisconnect: () => {
        if (active) setWsConnected(false);
      },
      onWebSocketClose: () => {
        if (active) setWsConnected(false);
      },
    });

    client.activate();
    stompRef.current = client;

    return () => {
      active = false;
      if (retryTimer) {
        window.clearTimeout(retryTimer);
        retryTimer = null;
      }
      setWsConnected(false);
      if (stompRef.current) {
        void stompRef.current.deactivate();
        stompRef.current = null;
      }
    };
  }, [workspaceId, wsReady, queryClient]);

  const inviteMemberMutation = useMutation({
    mutationFn: (payload) => api.post(`/teams/${overviewQuery.data.team.id}/invitations`, payload),
    onSuccess: () => {
      notify({ title: 'Team invitation sent', tone: 'success' });
      setInviteIdent('');
      queryClient.invalidateQueries({ queryKey: ['workspace', workspaceId] });
    },
    onError: (err) => {
      notify({ title: 'Invitation failed', description: err.message, tone: 'danger' });
    },
  });

  if (overviewQuery.isLoading) {
    return (
      <div className="synergia-container py-10">
        <PageSkeleton rows={4} />
      </div>
    );
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <div className="synergia-container py-10">
        <ErrorState
          title="Workspace access restricted or unavailable"
          message={
            overviewQuery.error?.message ||
            'You do not have permission to view this private team workspace.'
          }
          onRetry={() => overviewQuery.refetch()}
        />
      </div>
    );
  }

  const ws = overviewQuery.data;
  const challenge = challengeQuery.data;
  const activity = activityQuery.data || [];

  const handleTabChange = (nextTab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', nextTab);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="synergia-container py-8 space-y-6">
      {/* Workspace Workbench Header */}
      <header className="space-y-4 border-b border-[var(--border-hairline)] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <Link
              to="/workspaces"
              className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Workspaces</span>
            </Link>
            <span>/</span>
            <span className="text-[var(--text-secondary)]">
              {ws.team ? ws.team.name : 'Blind Review Workspace'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                wsConnected
                  ? 'border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)]'
              }`}
            >
              <Radio className="h-3 w-3" aria-hidden="true" />
              <span>{wsConnected ? 'Live updates on' : 'Auto-saving'}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusToBadgeVariant(ws.status)}>{humanizeToken(ws.status)}</Badge>
              <Badge variant="outline">{humanizeToken(ws.workspaceRole)}</Badge>
              {ws.showcase ? <ShowcaseBadge kind="workspace" /> : null}
              {ws.challengeDueAt ? (
                <span className="text-xs text-[var(--text-muted)]">
                  Challenge due {formatDate(ws.challengeDueAt)}
                </span>
              ) : null}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              {ws.title}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Challenge:{' '}
              <Link
                to={`/challenges/${ws.challengeSlug}`}
                className="font-medium text-[var(--accent)] hover:underline"
              >
                {ws.challengeTitle}
              </Link>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-[var(--radius-lg)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-xs tnum shrink-0">
            <div>
              <p className="text-[var(--text-muted)]">Progress</p>
              <p className="mt-0.5 font-mono text-base font-semibold text-[var(--text-primary)]">
                {ws.overallProgressPercent}%
              </p>
            </div>
            <div className="border-l border-[var(--border-hairline)] pl-3">
              <p className="text-[var(--text-muted)]">Done Tasks</p>
              <p className="mt-0.5 font-mono text-base font-semibold text-[var(--success)]">
                {ws.doneTasks}/{ws.totalActiveTasks}
              </p>
            </div>
            <div className="border-l border-[var(--border-hairline)] pl-3">
              <p className="text-[var(--text-muted)]">Blocked</p>
              <p
                className={`mt-0.5 font-mono text-base font-semibold ${
                  ws.blockedTasks > 0 ? 'text-[var(--danger)]' : 'text-[var(--text-primary)]'
                }`}
              >
                {ws.blockedTasks}
              </p>
            </div>
          </div>
        </div>
      </header>

      {ws.showcase ? <ShowcaseNotice kind="workspace" /> : null}

      {/* Guided Next Step Strip */}
      {(() => {
        let nextTitle = 'Work through your team checklist and share files';
        let nextTab = 'plan';
        let nextLabel = 'Go to Plan & Tasks';
        if (ws.status === 'COMPLETED') {
          nextTitle = 'This project is complete. View or share your published solution';
          nextTab = 'impact';
          nextLabel = 'Open Impact & Solution';
        } else if (!ws.milestones?.length || ws.totalActiveTasks === 0) {
          nextTitle = 'First step: break the goal into simple milestones and tasks';
          nextTab = 'plan';
          nextLabel = 'Start in Plan & Tasks';
        } else if (ws.overallProgressPercent >= 100 && ws.canSubmitDeliverables) {
          nextTitle = 'All tasks are done. Upload or submit your finished package for review';
          nextTab = 'deliverables';
          nextLabel = 'Open Deliverables';
        }
        return (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--accent-border)] bg-[var(--accent-soft)]/35 px-4 py-2.5 text-xs">
            <span className="font-medium text-[var(--text-primary)]">{nextTitle}</span>
            {activeTab !== nextTab ? (
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => handleTabChange(nextTab)}
              >
                {nextLabel}
              </Button>
            ) : null}
          </div>
        );
      })()}

      {/* Main Workspace Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="overview">
            <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="plan">Plan &amp; Tasks</TabsTrigger>
          <TabsTrigger value="discussion">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Discussion
          </TabsTrigger>
          <TabsTrigger value="research">Research</TabsTrigger>
          <TabsTrigger value="decisions">Decisions</TabsTrigger>
          <TabsTrigger value="files">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Files
          </TabsTrigger>
          <TabsTrigger value="deliverables">
            <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Deliverables
          </TabsTrigger>
          <TabsTrigger value="evaluation">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            Evaluation
          </TabsTrigger>
          <TabsTrigger value="impact">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            Impact &amp; Solution
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Challenge Brief &amp; Expected Deliverables</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-[var(--text-secondary)]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)] mb-1">
                      Problem Scope
                    </p>
                    <p className="whitespace-pre-line leading-relaxed">{ws.problemStatement}</p>
                  </div>
                  <div className="border-t border-[var(--border-hairline)] pt-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)] mb-1">
                      Required Deliverables
                    </p>
                    <p className="whitespace-pre-line leading-relaxed">{ws.expectedDeliverables}</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <CardTitle>Milestone Trajectory</CardTitle>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => handleTabChange('plan')}
                  >
                    Manage Plan
                  </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                  {ws.milestones?.length ? (
                    ws.milestones.map((ms) => (
                      <div key={ms.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-[var(--text-primary)]">{ms.title}</span>
                          <span className="font-mono text-[var(--text-muted)] tnum">
                            {ms.progressPercent}% ({ms.doneTasks}/{ms.activeTasks})
                          </span>
                        </div>
                        <ProgressBar value={ms.progressPercent} label={ms.title} />
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">
                      No milestones created yet. Switch to Plan &amp; Tasks to structure delivery
                      phases.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-5 space-y-6">
              {/* Team Roster (hidden cleanly during blind review for evaluators) */}
              {ws.team ? (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                      <CardTitle>{ws.team.name}</CardTitle>
                    </div>
                    {ws.team.inviteCode ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        aria-label={
                          copiedCode
                            ? 'Team invite code copied'
                            : `Copy team invite code ${ws.team.inviteCode}`
                        }
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(ws.team.inviteCode);
                            setCopiedCode(true);
                            window.setTimeout(() => setCopiedCode(false), 1800);
                          } catch {
                            notify({ title: `Invite code: ${ws.team.inviteCode}`, tone: 'info' });
                          }
                        }}
                      >
                        {copiedCode ? (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span className="font-mono">{ws.team.inviteCode}</span>
                      </Button>
                    ) : null}
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2.5">
                      {(ws.team.activeMembers || []).map((m) => (
                        <div key={m.id} className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar size="sm" name={m.displayName} />
                            <div className="min-w-0">
                              <Link
                                to={`/builders/${m.username}`}
                                className="block truncate text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                              >
                                {m.displayName}
                              </Link>
                              {m.responsibilities ? (
                                <p className="truncate text-[11px] text-[var(--text-muted)]">
                                  {m.responsibilities}
                                </p>
                              ) : null}
                            </div>
                          </div>
                          <Badge variant="outline">{humanizeToken(m.role)}</Badge>
                        </div>
                      ))}
                    </div>

                    {ws.workspaceRole === 'TEAM_LEAD' || ws.isOrgManager ? (
                      <form
                        className="border-t border-[var(--border-hairline)] pt-4 space-y-2.5"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!inviteIdent.trim()) return;
                          inviteMemberMutation.mutate({
                            identifier: inviteIdent.trim(),
                            role: inviteRole,
                          });
                        }}
                      >
                        <p className="text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                          <UserPlus
                            className="h-3.5 w-3.5 text-[var(--accent)]"
                            aria-hidden="true"
                          />
                          <span>Invite Collaborator</span>
                        </p>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <Input
                            value={inviteIdent}
                            onChange={(e) => setInviteIdent(e.target.value)}
                            placeholder="Username or email"
                            aria-label="Teammate username or email"
                            className="flex-1"
                          />
                          <SelectNative
                            aria-label="Teammate role"
                            value={inviteRole}
                            onChange={(e) => setInviteRole(e.target.value)}
                            className="sm:w-36"
                          >
                            <option value="CONTRIBUTOR">Contributor</option>
                            <option value="MENTOR">Mentor</option>
                          </SelectNative>
                          <Button type="submit" size="sm" loading={inviteMemberMutation.isPending}>
                            Invite
                          </Button>
                        </div>
                      </form>
                    ) : null}
                  </CardContent>
                </Card>
              ) : null}

              {/* Workspace Activity Stream */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                    <CardTitle>Recent Workspace Activity</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {activity.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">No activity recorded yet.</p>
                  ) : (
                    <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                      {activity.slice(0, 12).map((act, idx) => (
                        <div
                          key={`${act.kind}-${idx}`}
                          className="border-b border-[var(--border-hairline)] pb-2 last:border-b-0 last:pb-0 text-xs"
                        >
                          <p className="font-medium text-[var(--text-primary)]">{act.title}</p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {act.actorDisplayName} · {formatDateTime(act.timestamp)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="plan">
          <PlanTab workspace={ws} />
        </TabsContent>

        <TabsContent value="discussion">
          <DiscussionTab workspace={ws} />
        </TabsContent>

        <TabsContent value="research">
          <ResearchTab workspace={ws} />
        </TabsContent>

        <TabsContent value="decisions">
          <DecisionsTab workspace={ws} />
        </TabsContent>

        <TabsContent value="files">
          <FilesTab workspace={ws} />
        </TabsContent>

        <TabsContent value="deliverables">
          <DeliverablesTab workspace={ws} />
        </TabsContent>

        <TabsContent value="evaluation">
          <EvaluationTab workspace={ws} challenge={challenge} />
        </TabsContent>

        <TabsContent value="impact">
          <ImpactTab workspace={ws} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
