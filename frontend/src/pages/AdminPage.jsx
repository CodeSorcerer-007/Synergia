import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Search, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { FormField, Input, SelectNative, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  VerificationBadge,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import {
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/overlay';
import { EmptyState, ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { formatDateTime, humanizeToken } from '@/lib/formatters';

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

        <TabsContent value="challenges" className="space-y-4">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Pending Review Challenges
          </h2>
          {pendingChallenges.length === 0 ? (
            <EmptyState
              title="Review queue is clear"
              description="Unverified organizations submitting first challenges appear here for approval."
            />
          ) : (
            <div className="space-y-3">
              {pendingChallenges.map((ch) => (
                <Card
                  key={ch.id}
                  className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={statusToBadgeVariant(ch.status)}>
                        {humanizeToken(ch.status)}
                      </Badge>
                      <span className="text-xs text-[var(--text-muted)]">
                        {ch.publisher?.organizationName || ch.publisher?.creatorDisplayName}
                      </span>
                    </div>
                    <Link
                      to={`/challenges/${ch.slug}`}
                      className="block text-base font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                    >
                      {ch.title}
                    </Link>
                    <p className="text-xs text-[var(--text-secondary)]">{ch.summary}</p>
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      loading={challengeDecisionMutation.isPending}
                      onClick={() =>
                        challengeDecisionMutation.mutate({
                          challengeId: ch.id,
                          decision: 'APPROVE',
                          note: 'Approved by moderator.',
                        })
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Approve
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        setRejectReason('');
                        setConfirmDecision({
                          kind: 'challenge-reject',
                          challengeId: ch.id,
                          title: `Reject "${ch.title}"?`,
                          desc: 'The organization will receive a formal rejection notification and the challenge will remain hidden.',
                        });
                      }}
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Reject
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Safety &amp; Policy Reports
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {['', 'OPEN', 'APPEALED', 'ESCALATED', 'RESOLVED'].map((st) => (
                <button
                  key={st || 'ALL'}
                  type="button"
                  onClick={() => setReportFilter(st)}
                  className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    reportFilter === st
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {st || 'ALL'}
                </button>
              ))}
            </div>
          </div>

          {reports.length === 0 ? (
            <EmptyState
              title="No matching moderation reports"
              description="Reports filed by users or appealed by content owners appear here."
            />
          ) : (
            <div className="space-y-3">
              {reports.map((rep) => (
                <Card key={rep.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={statusToBadgeVariant(rep.status)}>{rep.status}</Badge>
                        <Badge variant="outline">{rep.targetType}</Badge>
                        <span className="font-mono text-xs text-[var(--text-muted)]">
                          {rep.targetId}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-[var(--text-primary)]">
                        {rep.reason}
                      </h3>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setResolveTarget(rep);
                        setResolveAction('REQUEST_CHANGES');
                        setResolveNotes(rep.resolutionNotes || '');
                      }}
                    >
                      Resolve / Update
                    </Button>
                  </div>

                  {rep.details ? (
                    <p className="text-sm text-[var(--text-secondary)]">{rep.details}</p>
                  ) : null}

                  {rep.appealNote ? (
                    <div className="rounded-[var(--radius-sm)] border border-[var(--warning-border)] bg-[var(--warning-soft)] p-3 text-xs">
                      <strong className="text-[var(--text-primary)]">Owner Appeal Note: </strong>
                      <span className="text-[var(--text-secondary)]">{rep.appealNote}</span>
                    </div>
                  ) : null}

                  {rep.resolutionNotes ? (
                    <p className="text-xs text-[var(--text-muted)]">
                      Resolution ({rep.resolutionAction}): {rep.resolutionNotes}
                    </p>
                  ) : null}
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="audit" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Immutable Audit Trail
            </h2>
            <Input
              value={auditActionFilter}
              onChange={(e) => setAuditActionFilter(e.target.value)}
              placeholder="Filter by action code..."
              aria-label="Filter audit logs"
              className="w-60 font-mono text-xs"
            />
          </div>

          <Card>
            <div className="divide-y divide-[var(--border-hairline)]">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="font-mono">
                      {log.action}
                    </Badge>
                    <span className="font-medium text-[var(--text-primary)]">
                      {log.actorEmail || 'system'}
                    </span>
                    {log.resourceType ? (
                      <span className="text-[var(--text-muted)]">{log.resourceType}</span>
                    ) : null}
                  </div>
                  <span className="font-mono text-[var(--text-muted)] tnum">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        {isPlatformAdmin ? (
          <TabsContent value="orgs" className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Organization Verification Controls
            </h2>
            <Card>
              <div className="divide-y divide-[var(--border-hairline)]">
                {orgs.map((o) => (
                  <div
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/organizations/${o.slug}`}
                          className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                        >
                          {o.name}
                        </Link>
                        <VerificationBadge status={o.verificationStatus || 'UNVERIFIED'} />
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">
                        {humanizeToken(o.orgType)} · {o.memberCount} member(s)
                      </p>
                    </div>

                    <SelectNative
                      aria-label={`Verification status for ${o.name}`}
                      value={o.verificationStatus}
                      onChange={(e) =>
                        verifyOrgMutation.mutate({
                          orgId: o.id,
                          verificationStatus: e.target.value,
                        })
                      }
                      className="h-8 w-40 text-xs py-0"
                    >
                      <option value="UNVERIFIED">Unverified</option>
                      <option value="VERIFIED">Verified</option>
                    </SelectNative>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>
        ) : null}

        {isPlatformAdmin ? (
          <TabsContent value="users" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Platform User Accounts
              </h2>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <Input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name or email..."
                  aria-label="Search platform users"
                  className="pl-8 w-64"
                />
              </div>
            </div>

            <Card>
              <div className="divide-y divide-[var(--border-hairline)]">
                {filteredUsers.map((u) => (
                  <div
                    key={u.userId}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-medium text-[var(--text-primary)]">
                        {u.displayName}{' '}
                        <span className="font-mono text-xs text-[var(--text-muted)]">
                          @{u.username}
                        </span>
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">{u.email}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={statusToBadgeVariant(u.status)}>{u.status}</Badge>
                      {u.userId === user?.userId ? (
                        <Badge variant="accent">Current Admin Session</Badge>
                      ) : (
                        <>
                          <SelectNative
                            aria-label={`Platform role for ${u.username}`}
                            value={u.platformRole}
                            onChange={(e) =>
                              updateUserMutation.mutate({
                                userId: u.userId,
                                payload: { platformRole: e.target.value, status: u.status },
                              })
                            }
                            className="h-7 w-auto text-xs py-0 px-2"
                          >
                            <option value="USER">USER</option>
                            <option value="MODERATOR">MODERATOR</option>
                            <option value="PLATFORM_ADMIN">PLATFORM_ADMIN</option>
                          </SelectNative>

                          <SelectNative
                            aria-label={`Account status for ${u.username}`}
                            value={u.status}
                            onChange={(e) => {
                              const nextStatus = e.target.value;
                              if (nextStatus === 'RESTRICTED' || nextStatus === 'DEACTIVATED') {
                                setConfirmDecision({
                                  kind: 'user-status',
                                  userId: u.userId,
                                  platformRole: u.platformRole,
                                  nextStatus,
                                  title: `Set @${u.username} to ${nextStatus}?`,
                                  desc: 'Restricting or deactivating revokes active refresh sessions immediately.',
                                });
                              } else {
                                updateUserMutation.mutate({
                                  userId: u.userId,
                                  payload: { platformRole: u.platformRole, status: nextStatus },
                                });
                              }
                            }}
                            className="h-7 w-auto text-xs py-0 px-2"
                          >
                            <option value="ACTIVE">ACTIVE</option>
                            <option value="RESTRICTED">RESTRICTED</option>
                            <option value="DEACTIVATED">DEACTIVATED</option>
                          </SelectNative>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>
        ) : null}
      </Tabs>

      {/* Moderation Report Resolution Dialog */}
      <Dialog open={Boolean(resolveTarget)} onOpenChange={(o) => !o && setResolveTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Resolve Moderation Report</DialogTitle>
            <DialogDescription>
              Select an audited outcome for report #{resolveTarget?.id?.slice(0, 8)}.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!resolveTarget || resolveNotes.trim().length < 5) return;
              resolveReportMutation.mutate({
                reportId: resolveTarget.id,
                action: resolveAction,
                resolutionNotes: resolveNotes.trim(),
              });
            }}
          >
            <FormField label="Moderation Action" htmlFor="rep-action">
              <SelectNative
                id="rep-action"
                value={resolveAction}
                onChange={(e) => setResolveAction(e.target.value)}
              >
                <option value="DISMISS">Dismiss Report</option>
                <option value="REQUEST_CHANGES">Request Changes</option>
                <option value="HIDE_CONTENT">Hide Reported Content</option>
                <option value="RESTRICT_ACCOUNT">Restrict Account (Revokes Sessions)</option>
                <option value="ESCALATE">Escalate to Platform Admin</option>
              </SelectNative>
            </FormField>
            <FormField label="Audit Resolution Notes" htmlFor="rep-notes" required>
              <Textarea
                id="rep-notes"
                required
                minLength={5}
                value={resolveNotes}
                onChange={(e) => setResolveNotes(e.target.value)}
                placeholder="Document specific policy findings and follow-up obligations..."
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setResolveTarget(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={
                  resolveAction === 'HIDE_CONTENT' || resolveAction === 'RESTRICT_ACCOUNT'
                    ? 'danger'
                    : 'primary'
                }
                loading={resolveReportMutation.isPending}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Execute Action
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Challenge Reject & Destructive User Guardrail Dialogs */}
      <Dialog
        open={confirmDecision?.kind === 'challenge-reject'}
        onOpenChange={(o) => {
          if (!o) {
            setConfirmDecision(null);
            setRejectReason('');
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{confirmDecision?.title}</DialogTitle>
            <DialogDescription>{confirmDecision?.desc}</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!confirmDecision) return;
              challengeDecisionMutation.mutate({
                challengeId: confirmDecision.challengeId,
                decision: 'REJECT',
                note: rejectReason.trim() || 'Rejected during moderation review.',
              });
            }}
          >
            <FormField label="Moderation Feedback Note" htmlFor="reject-challenge-note">
              <Textarea
                id="reject-challenge-note"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain what needs clarification or correction before resubmission..."
                maxLength={600}
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setConfirmDecision(null);
                  setRejectReason('');
                }}
              >
                Cancel
              </Button>
              <Button type="submit" variant="danger" loading={challengeDecisionMutation.isPending}>
                Confirm Rejection
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDecision?.kind === 'user-status'}
        onOpenChange={(o) => !o && setConfirmDecision(null)}
        title={confirmDecision?.title}
        description={confirmDecision?.desc}
        confirmLabel="Confirm Action"
        loading={updateUserMutation.isPending}
        onConfirm={() => {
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
      />
    </div>
  );
}
