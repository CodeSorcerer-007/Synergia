import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Badge, Card, CardContent, statusToBadgeVariant } from '@/components/ui/primitives';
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

export function AdminPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const isAdmin = user?.platformRole === 'PLATFORM_ADMIN';

  const [reportAction, setReportAction] = useState('HIDE_CONTENT');
  const [reportNotes, setReportNotes] = useState(
    'Reviewed against SYNERGIA community safety guidelines.'
  );

  const overviewQuery = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => api.get('/admin/overview'),
  });

  const pendingChallengesQuery = useQuery({
    queryKey: ['admin', 'pending-challenges'],
    queryFn: () => api.get('/admin/challenges/pending?size=25'),
  });

  const reportsQuery = useQuery({
    queryKey: ['admin', 'reports'],
    queryFn: () => api.get('/admin/moderation/reports?size=30'),
  });

  const auditLogsQuery = useQuery({
    queryKey: ['admin', 'audit-logs'],
    queryFn: () => api.get('/admin/audit-logs?size=40'),
  });

  const usersQuery = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => api.get('/admin/users?size=50'),
    enabled: isAdmin,
  });

  const orgsQuery = useQuery({
    queryKey: ['admin', 'organizations'],
    queryFn: () => api.get('/admin/organizations?size=50'),
    enabled: isAdmin,
  });

  const decideChallengeMutation = useMutation({
    mutationFn: ({ id, decision }) =>
      api.post(`/admin/challenges/${id}/decide`, {
        decision,
        note: `Moderation decision: ${decision}`,
      }),
    onSuccess: () => {
      toast({ title: 'Challenge moderation updated', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (err) =>
      toast({ title: 'Decision failed', description: err.message, variant: 'danger' }),
  });

  const resolveReportMutation = useMutation({
    mutationFn: (id) =>
      api.post(`/admin/moderation/reports/${id}/resolve`, {
        action: reportAction,
        resolutionNotes: reportNotes,
      }),
    onSuccess: () => {
      toast({ title: 'Report resolved', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (err) =>
      toast({ title: 'Resolve failed', description: err.message, variant: 'danger' }),
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ userId, payload }) => api.patch(`/admin/users/${userId}`, payload),
    onSuccess: () => {
      toast({ title: 'User record updated', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (err) =>
      toast({ title: 'Update failed', description: err.message, variant: 'danger' }),
  });

  const verifyOrgMutation = useMutation({
    mutationFn: ({ id, verificationStatus }) =>
      api.patch(`/admin/organizations/${id}/verification`, { verificationStatus }),
    onSuccess: () => {
      toast({ title: 'Organization verification updated', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['admin', 'organizations'] });
    },
    onError: (err) =>
      toast({ title: 'Update failed', description: err.message, variant: 'danger' }),
  });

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
        <ErrorState message={overviewQuery.error?.message || 'Moderation access required.'} />
      </div>
    );
  }

  const ov = overviewQuery.data;
  const pending = pendingChallengesQuery.data?.content ?? [];
  const reports = reportsQuery.data?.content ?? [];
  const logs = auditLogsQuery.data?.content ?? [];
  const usersList = usersQuery.data?.content ?? [];
  const orgsList = orgsQuery.data?.content ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <div className="flex items-center gap-2">
          <Badge variant="accent">{user?.platformRole}</Badge>
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text)]">
          Moderation &amp; Platform Console
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Review pending challenges, triage safety reports, inspect audit logs, and manage
          governance roles.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-[var(--text-muted)]">Pending Review Challenges</p>
            <p className="mt-1 text-2xl font-bold text-[var(--warning)]">
              {ov.pendingReviewChallenges}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-[var(--text-muted)]">Open Reports</p>
            <p className="mt-1 text-2xl font-bold text-[var(--danger)]">{ov.openReports}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-[var(--text-muted)]">Published Challenges</p>
            <p className="mt-1 text-2xl font-bold">{ov.publishedChallenges}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-[var(--text-muted)]">Verified Solutions</p>
            <p className="mt-1 text-2xl font-bold text-[var(--success)]">{ov.totalSolutions}</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending Challenges ({pending.length})</TabsTrigger>
          <TabsTrigger value="reports">Safety Reports ({reports.length})</TabsTrigger>
          {isAdmin && <TabsTrigger value="orgs">Organizations ({orgsList.length})</TabsTrigger>}
          {isAdmin && <TabsTrigger value="users">Users ({usersList.length})</TabsTrigger>}
          <TabsTrigger value="audit">Audit Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-3">
          {pending.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No challenges currently waiting in the moderation queue.
            </p>
          ) : (
            pending.map((ch) => (
              <Card key={ch.id}>
                <CardContent className="pt-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <Badge variant="warning">PENDING REVIEW</Badge>
                    <h2 className="mt-1.5 font-semibold text-[var(--text)]">
                      <Link to={`/challenges/${ch.slug}`} className="hover:text-[var(--accent)]">
                        {ch.title}
                      </Link>
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      {ch.publisher?.organizationName} · {ch.categoryName}
                    </p>
                    <p className="mt-1 text-sm text-[var(--text-muted)]">{ch.summary}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() =>
                        decideChallengeMutation.mutate({ id: ch.id, decision: 'APPROVE' })
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Publish
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() =>
                        decideChallengeMutation.mutate({ id: ch.id, decision: 'REJECT' })
                      }
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div>
              <Label>Resolution Action</Label>
              <Select value={reportAction} onValueChange={setReportAction}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DISMISS">Dismiss</SelectItem>
                  <SelectItem value="REQUEST_CHANGES">Request Changes</SelectItem>
                  <SelectItem value="HIDE_CONTENT">Hide Content</SelectItem>
                  <SelectItem value="RESTRICT_ACCOUNT">Restrict Account</SelectItem>
                  <SelectItem value="ESCALATE">Escalate</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="mod-note">Resolution Note</Label>
              <Input
                id="mod-note"
                className="mt-1"
                value={reportNotes}
                onChange={(e) => setReportNotes(e.target.value)}
              />
            </div>
          </div>

          {reports.map((r) => (
            <Card key={r.id}>
              <CardContent className="pt-5 flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={statusToBadgeVariant(r.status)}>{r.status}</Badge>
                    <Badge variant="outline">{r.targetType}</Badge>
                    <span className="text-xs text-[var(--text-muted)]">
                      {formatDate(r.createdAt, { includeTime: true })}
                    </span>
                  </div>
                  <p className="font-semibold text-sm text-[var(--text)] flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4 text-[var(--danger)]" /> {r.reason}
                  </p>
                  {r.details && <p className="text-sm text-[var(--text-muted)]">{r.details}</p>}
                  <p className="text-xs text-[var(--text-muted)]">
                    Target UUID: <span className="font-mono">{r.targetId}</span>
                  </p>
                  {r.resolutionNotes && (
                    <p className="text-xs text-[var(--success)]">
                      Resolution: {r.resolutionAction} — {r.resolutionNotes}
                    </p>
                  )}
                </div>

                {['OPEN', 'ESCALATED', 'APPEALED'].includes(r.status) && (
                  <Button
                    size="sm"
                    disabled={resolveReportMutation.isPending}
                    onClick={() => resolveReportMutation.mutate(r.id)}
                  >
                    Apply Action
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {isAdmin && (
          <TabsContent value="orgs" className="space-y-3">
            {orgsList.map((o) => (
              <Card key={o.id}>
                <CardContent className="pt-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Link
                      to={`/organizations/${o.slug}`}
                      className="font-semibold text-sm text-[var(--text)] hover:text-[var(--accent)]"
                    >
                      {o.name}
                    </Link>
                    <p className="text-xs text-[var(--text-muted)]">
                      {o.orgType} · {o.memberCount} members
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={o.verificationStatus === 'VERIFIED' ? 'success' : 'outline'}>
                      <ShieldCheck className="mr-1 h-3 w-3" /> {o.verificationStatus}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        verifyOrgMutation.mutate({
                          id: o.id,
                          verificationStatus:
                            o.verificationStatus === 'VERIFIED' ? 'UNVERIFIED' : 'VERIFIED',
                        })
                      }
                    >
                      {o.verificationStatus === 'VERIFIED'
                        ? 'Revoke Verification'
                        : 'Mark Verified'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        )}

        {isAdmin && (
          <TabsContent value="users" className="space-y-2.5">
            {usersList.map((u) => (
              <Card key={u.userId}>
                <CardContent className="pt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-semibold text-[var(--text)]">
                      {u.displayName}{' '}
                      <span className="text-xs text-[var(--text-muted)]">({u.email})</span>
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">@{u.username}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      value={u.platformRole}
                      onValueChange={(platformRole) =>
                        updateUserMutation.mutate({ userId: u.userId, payload: { platformRole } })
                      }
                    >
                      <SelectTrigger className="h-8 w-40 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USER">USER</SelectItem>
                        <SelectItem value="MODERATOR">MODERATOR</SelectItem>
                        <SelectItem value="PLATFORM_ADMIN">PLATFORM_ADMIN</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={u.status}
                      onValueChange={(status) =>
                        updateUserMutation.mutate({ userId: u.userId, payload: { status } })
                      }
                    >
                      <SelectTrigger className="h-8 w-36 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                        <SelectItem value="RESTRICTED">RESTRICTED</SelectItem>
                        <SelectItem value="DEACTIVATED">DEACTIVATED</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        )}

        <TabsContent value="audit" className="space-y-2">
          {logs.map((l) => (
            <div
              key={l.id}
              className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <Badge variant="outline">{l.action}</Badge>
                <span className="ml-2 text-[var(--text)]">{l.resourceType}</span>
                {l.actorIdentifier && (
                  <span className="ml-2 text-[var(--text-muted)]">by {l.actorIdentifier}</span>
                )}
              </div>
              <span className="text-[var(--text-muted)]">
                {formatDate(l.createdAt, { includeTime: true })}
              </span>
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
