import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldAlert } from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { Card } from '@/components/ui/primitives';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/overlay';
import { ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { humanizeToken } from '@/lib/formatters';
import { ModerationReportsTab, PendingChallengesTab } from '@/pages/admin/ModerationQueueTabs';
import {
  AuditLogsTab,
  OrganizationsVerificationTab,
  UsersGovernanceTab,
} from '@/pages/admin/GovernanceTabs';
import { AdminActionDialogs } from '@/pages/admin/AdminActionDialogs';

export function AdminPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const isPlatformAdmin = user?.platformRole === 'PLATFORM_ADMIN';

  const [reportFilter, setReportFilter] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState('');
  const [userSearch, setUserSearch] = useState('');

  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolveAction, setResolveAction] = useState('REQUEST_CHANGES');
  const [resolveNotes, setResolveNotes] = useState('');

  const [confirmDecision, setConfirmDecision] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const overviewQuery = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => api.get('/admin/overview'),
  });

  const pendingQuery = useQuery({
    queryKey: ['admin', 'pending-challenges'],
    queryFn: () => api.get('/admin/challenges/pending?size=25'),
  });

  const reportsQuery = useQuery({
    queryKey: ['admin', 'reports', reportFilter],
    queryFn: () =>
      api.get(`/admin/moderation/reports?size=25${reportFilter ? `&status=${reportFilter}` : ''}`),
  });

  const auditQuery = useQuery({
    queryKey: ['admin', 'audit-logs', auditActionFilter],
    queryFn: () =>
      api.get(
        `/admin/audit-logs?size=30${
          auditActionFilter.trim() ? `&action=${encodeURIComponent(auditActionFilter.trim())}` : ''
        }`
      ),
  });

  const usersQuery = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => api.get('/admin/users?size=50'),
    enabled: isPlatformAdmin,
  });

  const orgsQuery = useQuery({
    queryKey: ['admin', 'organizations'],
    queryFn: () => api.get('/admin/organizations?size=50'),
    enabled: isPlatformAdmin,
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin'] });
  };

  const challengeDecisionMutation = useMutation({
    mutationFn: ({ challengeId, decision, note }) =>
      api.post(`/admin/challenges/${challengeId}/decide`, { decision, note }),
    onSuccess: () => {
      setConfirmDecision(null);
      setRejectReason('');
      notify({ title: 'Challenge moderation recorded', tone: 'success' });
      refreshAll();
    },
    onError: (err) =>
      notify({ title: 'Decision failed', description: err.message, tone: 'danger' }),
  });

  const resolveReportMutation = useMutation({
    mutationFn: ({ reportId, action, resolutionNotes }) =>
      api.post(`/admin/moderation/reports/${reportId}/resolve`, { action, resolutionNotes }),
    onSuccess: () => {
      setResolveTarget(null);
      setResolveNotes('');
      notify({ title: 'Moderation report resolved', tone: 'success' });
      refreshAll();
    },
    onError: (err) =>
      notify({ title: 'Resolution failed', description: err.message, tone: 'danger' }),
  });

  const verifyOrgMutation = useMutation({
    mutationFn: ({ orgId, verificationStatus }) =>
      api.patch(`/admin/organizations/${orgId}/verification`, { verificationStatus }),
    onSuccess: () => {
      notify({ title: 'Organization verification updated', tone: 'success' });
      refreshAll();
    },
    onError: (err) =>
      notify({ title: 'Verification update failed', description: err.message, tone: 'danger' }),
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ userId, payload }) => api.patch(`/admin/users/${userId}`, payload),
    onSuccess: () => {
      setConfirmDecision(null);
      notify({ title: 'User status/role updated', tone: 'success' });
      refreshAll();
    },
    onError: (err) =>
      notify({ title: 'User update failed', description: err.message, tone: 'danger' }),
  });

  if (overviewQuery.isLoading) {
    return (
      <div className="synergia-container py-10">
        <PageSkeleton rows={4} />
      </div>
    );
  }

  if (overviewQuery.isError) {
    return (
      <div className="synergia-container py-10">
        <ErrorState
          title="Moderation console access denied or unavailable"
          message={overviewQuery.error?.message}
        />
      </div>
    );
  }

  const ov = overviewQuery.data;
  const pendingChallenges = pendingQuery.data?.content || [];
  const reports = reportsQuery.data?.content || [];
  const auditLogs = auditQuery.data?.content || [];
  const allUsers = usersQuery.data?.content || [];
  const filteredUsers = userSearch.trim()
    ? allUsers.filter((u) =>
        `${u.displayName} ${u.email} ${u.username}`
          .toLowerCase()
          .includes(userSearch.trim().toLowerCase())
      )
    : allUsers;
  const orgs = orgsQuery.data?.content || [];

  return (
    <div className="synergia-container py-10 space-y-8">
      <header className="space-y-1.5 border-b border-[var(--border-hairline)] pb-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          <span>{humanizeToken(user?.platformRole)}</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Moderation &amp; Platform Console
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Audited challenge review, confidential report triage, organization verification, and role
          governance.
        </p>
      </header>

      {ov ? (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 tnum">
          {[
            { label: 'Users', val: ov.totalUsers },
            { label: 'Organizations', val: ov.totalOrganizations },
            { label: 'Challenges', val: ov.totalChallenges },
            { label: 'Published', val: ov.publishedChallenges },
            { label: 'Pending Review', val: ov.pendingReviewChallenges },
            { label: 'Open Reports', val: ov.openReports },
            { label: 'Escalated', val: ov.escalatedReports },
            { label: 'Solutions', val: ov.totalSolutions },
          ].map((m) => (
            <Card key={m.label} className="p-3.5">
              <p className="text-[11px] text-[var(--text-muted)] truncate">{m.label}</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">
                {m.val}
              </p>
            </Card>
          ))}
        </div>
      ) : null}

      <Tabs defaultValue="challenges">
        <TabsList>
          <TabsTrigger value="challenges">
            Pending Review Challenges ({pendingChallenges.length})
          </TabsTrigger>
          <TabsTrigger value="reports">Moderation Reports ({reports.length})</TabsTrigger>
          <TabsTrigger value="audit">Audit Logs</TabsTrigger>
          {isPlatformAdmin ? (
            <TabsTrigger value="orgs">Organizations Verification</TabsTrigger>
          ) : null}
          {isPlatformAdmin ? <TabsTrigger value="users">Users Governance</TabsTrigger> : null}
        </TabsList>

        <TabsContent value="challenges">
          <PendingChallengesTab
            pendingChallenges={pendingChallenges}
            isSubmitting={challengeDecisionMutation.isPending}
            onApprove={(challengeId) =>
              challengeDecisionMutation.mutate({
                challengeId,
                decision: 'APPROVE',
                note: 'Approved by moderator.',
              })
            }
            onRequestReject={(ch) => {
              setRejectReason('');
              setConfirmDecision({
                kind: 'challenge-reject',
                challengeId: ch.id,
                title: `Reject "${ch.title}"?`,
                desc: 'The organization will receive a formal rejection notification and the challenge will remain hidden.',
              });
            }}
          />
        </TabsContent>

        <TabsContent value="reports">
          <ModerationReportsTab
            reports={reports}
            reportFilter={reportFilter}
            onFilterChange={setReportFilter}
            onOpenResolve={(rep) => {
              setResolveTarget(rep);
              setResolveAction('REQUEST_CHANGES');
              setResolveNotes(rep.resolutionNotes || '');
            }}
          />
        </TabsContent>

        <TabsContent value="audit">
          <AuditLogsTab
            auditLogs={auditLogs}
            auditActionFilter={auditActionFilter}
            onFilterChange={setAuditActionFilter}
          />
        </TabsContent>

        {isPlatformAdmin ? (
          <TabsContent value="orgs">
            <OrganizationsVerificationTab
              orgs={orgs}
              onUpdateVerification={(orgId, verificationStatus) =>
                verifyOrgMutation.mutate({ orgId, verificationStatus })
              }
            />
          </TabsContent>
        ) : null}

        {isPlatformAdmin ? (
          <TabsContent value="users">
            <UsersGovernanceTab
              currentUserId={user?.userId}
              users={filteredUsers}
              userSearch={userSearch}
              onSearchChange={setUserSearch}
              onRoleChange={(u, platformRole) =>
                updateUserMutation.mutate({
                  userId: u.userId,
                  payload: { platformRole, status: u.status },
                })
              }
              onStatusChange={(u, nextStatus) => {
                if (nextStatus === 'RESTRICTED' || nextStatus === 'DEACTIVATED') {
                  setConfirmDecision({
                    kind: 'user-status',
                    userId: u.userId,
                    platformRole: u.platformRole,
                    nextStatus,
                    title: `Set @${u.username} to ${nextStatus}?`,
                    desc: 'Restricting or deactivating revokes active access tokens, refresh sessions, and live streams immediately.',
                  });
                } else {
                  updateUserMutation.mutate({
                    userId: u.userId,
                    payload: { platformRole: u.platformRole, status: nextStatus },
                  });
                }
              }}
            />
          </TabsContent>
        ) : null}
      </Tabs>

      <AdminActionDialogs
        resolveTarget={resolveTarget}
        resolveAction={resolveAction}
        resolveNotes={resolveNotes}
        onResolveActionChange={setResolveAction}
        onResolveNotesChange={setResolveNotes}
        onCloseResolve={() => setResolveTarget(null)}
        onSubmitResolve={(e) => {
          e.preventDefault();
          if (!resolveTarget || resolveNotes.trim().length < 5) return;
          resolveReportMutation.mutate({
            reportId: resolveTarget.id,
            action: resolveAction,
            resolutionNotes: resolveNotes.trim(),
          });
        }}
        isResolving={resolveReportMutation.isPending}
        confirmDecision={confirmDecision}
        rejectReason={rejectReason}
        onRejectReasonChange={setRejectReason}
        onCloseConfirm={() => {
          setConfirmDecision(null);
          setRejectReason('');
        }}
        onSubmitReject={(e) => {
          e.preventDefault();
          if (!confirmDecision) return;
          challengeDecisionMutation.mutate({
            challengeId: confirmDecision.challengeId,
            decision: 'REJECT',
            note: rejectReason.trim() || 'Rejected during moderation review.',
          });
        }}
        onConfirmUserStatus={() => {
          if (confirmDecision?.kind === 'user-status') {
            updateUserMutation.mutate({
              userId: confirmDecision.userId,
              payload: {
                platformRole: confirmDecision.platformRole,
                status: confirmDecision.nextStatus,
              },
            });
          }
        }}
        isDecidingChallenge={challengeDecisionMutation.isPending}
        isUpdatingUser={updateUserMutation.isPending}
      />
    </div>
  );
}
