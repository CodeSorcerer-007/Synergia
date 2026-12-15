import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  ClipboardCheck,
  FolderKanban,
  Plus,
  Settings,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api/client';
import { organizationSchema } from '@/lib/validation/schemas';
import { Button } from '@/components/ui/button';
import { FormField, Input, SelectNative, Textarea } from '@/components/ui/input';
import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  VerificationBadge,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import { ConfirmDialog, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/overlay';
import { EmptyState, ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { formatDate, humanizeToken } from '@/lib/formatters';

function toSlug(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function NewOrganizationPage() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [slugTouched, setSlugTouched] = useState(false);

  const form = useForm({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      orgType: 'CIVIC',
      website: '',
      visibility: 'PUBLIC',
    },
  });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/organizations', payload),
    onSuccess: (org) => {
      notify({
        title: 'Organization console created',
        description: `${org.name} is ready for challenges and member roles.`,
        tone: 'success',
      });
      queryClient.invalidateQueries({ queryKey: ['organizations', 'mine'] });
      navigate(`/org/${org.slug}`);
    },
    onError: (err) => {
      notify({ title: 'Creation failed', description: err.message, tone: 'danger' });
    },
  });

  const nameReg = form.register('name');

  return (
    <div className="synergia-container py-10 max-w-2xl space-y-6">
      <header className="space-y-1.5 border-b border-[var(--border-hairline)] pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
          Organization Onboarding
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Create Organization Console
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Publish structured engineering challenges, invite challenge managers, and oversee team
          workspaces.
        </p>
      </header>

      <Card>
        <CardContent className="pt-6">
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((vals) =>
              createMutation.mutate({
                ...vals,
                website: vals.website || null,
              })
            )}
          >
            <FormField
              label="Organization Name"
              htmlFor="org-name"
              required
              error={form.formState.errors.name?.message}
            >
              <Input
                id="org-name"
                placeholder="CivicGrid Digital Lab"
                error={form.formState.errors.name?.message}
                {...nameReg}
                onChange={(e) => {
                  nameReg.onChange(e);
                  if (!slugTouched) {
                    form.setValue('slug', toSlug(e.target.value), { shouldValidate: false });
                  }
                }}
              />
            </FormField>

            <FormField
              label="URL Slug"
              htmlFor="org-slug"
              required
              error={form.formState.errors.slug?.message}
              hint="Lowercase letters, numbers, and hyphens only."
            >
              <Input
                id="org-slug"
                className="font-mono"
                placeholder="civicgrid-digital-lab"
                error={form.formState.errors.slug?.message}
                {...form.register('slug', {
                  onChange: () => setSlugTouched(true),
                })}
              />
            </FormField>

            <FormField
              label="Description"
              htmlFor="org-desc"
              error={form.formState.errors.description?.message}
            >
              <Textarea
                id="org-desc"
                placeholder="Describe your organization's mission, focus domains, and verification standards..."
                error={form.formState.errors.description?.message}
                {...form.register('description')}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Organization Type" htmlFor="org-type">
                <SelectNative id="org-type" {...form.register('orgType')}>
                  <option value="CIVIC">Civic</option>
                  <option value="NONPROFIT">Nonprofit</option>
                  <option value="UNIVERSITY">University</option>
                  <option value="COMMUNITY">Community</option>
                  <option value="STARTUP">Startup</option>
                  <option value="ENTERPRISE">Enterprise</option>
                </SelectNative>
              </FormField>

              <FormField label="Visibility" htmlFor="org-vis">
                <SelectNative id="org-vis" {...form.register('visibility')}>
                  <option value="PUBLIC">Public</option>
                  <option value="MEMBERS_ONLY">Members Only</option>
                  <option value="PRIVATE">Private</option>
                </SelectNative>
              </FormField>

              <FormField
                label="Website (optional)"
                htmlFor="org-site"
                error={form.formState.errors.website?.message}
              >
                <Input
                  id="org-site"
                  type="url"
                  placeholder="https://org.example.org"
                  {...form.register('website')}
                />
              </FormField>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="submit" size="lg" loading={createMutation.isPending}>
                Create Organization Console
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export function OrgDashboardPage() {
  const { slug } = useParams();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [inviteIdent, setInviteIdent] = useState('');
  const [inviteRole, setInviteRole] = useState('CHALLENGE_MANAGER');
  const [removeTarget, setRemoveTarget] = useState(null);

  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [editLoaded, setEditLoaded] = useState(false);

  const orgQuery = useQuery({
    queryKey: ['organization', slug],
    queryFn: () => api.get(`/organizations/${slug}`),
  });

  const org = orgQuery.data;

  const dashQuery = useQuery({
    queryKey: ['org-dashboard', org?.id],
    queryFn: () => api.get(`/organizations/${org.id}/dashboard`),
    enabled: Boolean(org?.id),
  });

  const challengesQuery = useQuery({
    queryKey: ['org-challenges', org?.id],
    queryFn: () => api.get(`/challenges?orgId=${org.id}&size=50`),
    enabled: Boolean(org?.id),
  });

  const membersQuery = useQuery({
    queryKey: ['org-members', org?.id],
    queryFn: () => api.get(`/organizations/${org.id}/members`),
    enabled: Boolean(org?.id),
  });

  const workspacesQuery = useQuery({
    queryKey: ['org-workspaces', org?.id],
    queryFn: () => api.get(`/organizations/${org.id}/workspaces`),
    enabled: Boolean(org?.id),
  });

  if (org && !editLoaded) {
    setEditName(org.name || '');
    setEditDesc(org.description || '');
    setEditWebsite(org.website || '');
    setEditLoaded(true);
  }

  const inviteMutation = useMutation({
    mutationFn: (payload) => api.post(`/organizations/${org.id}/invitations`, payload),
    onSuccess: () => {
      setInviteIdent('');
      notify({ title: 'Organization invitation sent', tone: 'success' });
    },
    onError: (err) => {
      notify({ title: 'Invite failed', description: err.message, tone: 'danger' });
    },
  });

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }) =>
      api.patch(`/organizations/${org.id}/members/${userId}`, { role }),
    onSuccess: () => {
      notify({ title: 'Member role updated', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['org-members', org?.id] });
    },
    onError: (err) => {
      notify({ title: 'Role update failed', description: err.message, tone: 'danger' });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId) => api.delete(`/organizations/${org.id}/members/${userId}`),
    onSuccess: () => {
      setRemoveTarget(null);
      notify({ title: 'Member removed', tone: 'info' });
      queryClient.invalidateQueries({ queryKey: ['org-members', org?.id] });
    },
    onError: (err) => {
      notify({ title: 'Removal failed', description: err.message, tone: 'danger' });
    },
  });

  const updateOrgMutation = useMutation({
    mutationFn: (payload) => api.patch(`/organizations/${org.id}`, payload),
    onSuccess: () => {
      notify({ title: 'Organization settings updated', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['organization', slug] });
    },
    onError: (err) => {
      notify({ title: 'Update failed', description: err.message, tone: 'danger' });
    },
  });

  if (orgQuery.isLoading) {
    return (
      <div className="synergia-container py-10">
        <PageSkeleton rows={4} />
      </div>
    );
  }

  if (orgQuery.isError || !org) {
    return (
      <div className="synergia-container py-10">
        <ErrorState title="Organization console unavailable" message={orgQuery.error?.message} />
      </div>
    );
  }

  const dash = dashQuery.data;
  const challenges = challengesQuery.data?.content || [];
  const members = membersQuery.data || [];
  const workspaces = workspacesQuery.data || [];
  const canAdminOrg = org.myRole === 'OWNER' || org.myRole === 'ADMIN';

  const funnelData = (dash?.applicationFunnel || []).map((row) => ({
    status: humanizeToken(row.status),
    count: row.count,
  }));

  return (
    <div className="synergia-container py-10 space-y-8">
      <header className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Building2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <VerificationBadge status={org.verificationStatus || 'UNVERIFIED'} />
            {org.myRole ? <Badge variant="outline">Role: {humanizeToken(org.myRole)}</Badge> : null}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {org.name}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Challenge portfolio, applicant triage, active workspace oversight, and team permissions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to={`/organizations/${org.slug}`}>Public Profile</Link>
          </Button>
          <Button asChild size="sm">
            <Link to={`/org/${org.slug}/challenges/new`}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Publish New Challenge
            </Link>
          </Button>
        </div>
      </header>

      {/* Metrics Strip */}
      {dash ? (
        <div className="grid gap-3 grid-cols-2 md:grid-cols-5 tnum">
          {[
            { label: 'Published Briefs', val: dash.publishedChallenges },
            { label: 'Drafts', val: dash.draftChallenges },
            { label: 'Awaiting Triage', val: dash.awaitingReviewApplications },
            { label: 'Active Workspaces', val: dash.activeWorkspaces },
            { label: 'Completed Solutions', val: dash.completedSolutions },
          ].map((kpi) => (
            <Card key={kpi.label} className="p-4">
              <p className="text-xs text-[var(--text-muted)]">{kpi.label}</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">
                {kpi.val}
              </p>
            </Card>
          ))}
        </div>
      ) : null}

      <Tabs defaultValue="challenges">
        <TabsList>
          <TabsTrigger value="challenges">
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Challenges ({challenges.length})
          </TabsTrigger>
          <TabsTrigger value="workspaces">
            <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
            Workspaces ({workspaces.length})
          </TabsTrigger>
          <TabsTrigger value="members">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Members ({members.length})
          </TabsTrigger>
          {canAdminOrg ? (
            <TabsTrigger value="settings">
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              Settings
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="challenges" className="space-y-6">
          {challenges.length === 0 ? (
            <EmptyState
              title="No challenges created yet"
              description="Draft your first challenge brief and weighted rubric to invite capable teams."
              action={
                <Button asChild>
                  <Link to={`/org/${org.slug}/challenges/new`}>Create Challenge Draft</Link>
                </Button>
              }
            />
          ) : (
            <Card>
              <div className="divide-y divide-[var(--border-hairline)]">
                {challenges.map((ch) => (
                  <div
                    key={ch.id}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={statusToBadgeVariant(ch.status)}>
                          {humanizeToken(ch.status)}
                        </Badge>
                        <span className="text-xs text-[var(--text-muted)]">{ch.categoryName}</span>
                        {ch.dueAt ? (
                          <span className="text-xs text-[var(--text-muted)]">
                            Due {formatDate(ch.dueAt)}
                          </span>
                        ) : null}
                      </div>
                      <Link
                        to={`/challenges/${ch.slug}`}
                        className="block text-base font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                      >
                        {ch.title}
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/org/${org.slug}/challenges/${ch.id}/edit`}>Edit Brief</Link>
                      </Button>
                      <Button asChild size="sm">
                        <Link to={`/org/${org.slug}/challenges/${ch.id}/applications`}>
                          Applications
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {funnelData.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Application Funnel Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={funnelData}>
                      <CartesianGrid
                        stroke="var(--border-hairline)"
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis dataKey="status" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                      />
                      <ChartTooltip
                        contentStyle={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid var(--border-strong)',
                          borderRadius: '8px',
                          color: 'var(--text-primary)',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="workspaces" className="space-y-4">
          {workspaces.length === 0 ? (
            <EmptyState
              title="No active team workspaces yet"
              description="Workspaces provision automatically when an applicant is accepted into a challenge."
            />
          ) : (
            <Card>
              <div className="divide-y divide-[var(--border-hairline)]">
                {workspaces.map((w) => (
                  <div
                    key={w.workspaceId}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {w.workspaceTitle}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">{w.challengeTitle}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={statusToBadgeVariant(w.status)}>{w.status}</Badge>
                      <Button asChild size="sm" variant="outline">
                        <Link to={`/workspaces/${w.workspaceId}`}>Open Workspace</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="members" className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Team Roster &amp; Scoped Roles</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--border-hairline)]">
              {members.map((m) => (
                <div
                  key={m.memberId}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar size="sm" name={m.displayName} />
                    <div className="min-w-0">
                      <Link
                        to={`/builders/${m.username}`}
                        className="block truncate text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                      >
                        {m.displayName}
                      </Link>
                      <span className="text-xs text-[var(--text-muted)]">@{m.username}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {canAdminOrg ? (
                      <>
                        <SelectNative
                          aria-label={`Role for ${m.displayName}`}
                          value={m.role}
                          onChange={(e) =>
                            roleMutation.mutate({ userId: m.userId, role: e.target.value })
                          }
                          className="h-7 w-auto text-xs py-0 px-2"
                        >
                          <option value="OWNER">Owner</option>
                          <option value="ADMIN">Admin</option>
                          <option value="CHALLENGE_MANAGER">Challenge Manager</option>
                          <option value="MEMBER">Member</option>
                        </SelectNative>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          aria-label={`Remove ${m.displayName}`}
                          onClick={() => setRemoveTarget(m)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" aria-hidden="true" />
                        </Button>
                      </>
                    ) : (
                      <Badge variant="outline">{humanizeToken(m.role)}</Badge>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {canAdminOrg ? (
            <Card className="lg:col-span-5 h-fit">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <CardTitle>Invite Collaborator</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!inviteIdent.trim()) return;
                    inviteMutation.mutate({ identifier: inviteIdent.trim(), role: inviteRole });
                  }}
                >
                  <FormField label="Email or Username" htmlFor="org-inv-ident" required>
                    <Input
                      id="org-inv-ident"
                      required
                      value={inviteIdent}
                      onChange={(e) => setInviteIdent(e.target.value)}
                      placeholder="username or colleague@org.org"
                    />
                  </FormField>
                  <FormField label="Organization Role" htmlFor="org-inv-role">
                    <SelectNative
                      id="org-inv-role"
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                    >
                      <option value="ADMIN">Admin</option>
                      <option value="CHALLENGE_MANAGER">Challenge Manager</option>
                      <option value="MEMBER">Member</option>
                    </SelectNative>
                  </FormField>
                  <Button type="submit" className="w-full" loading={inviteMutation.isPending}>
                    Send Organization Invite
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        {canAdminOrg ? (
          <TabsContent value="settings">
            <Card className="max-w-2xl">
              <CardHeader>
                <CardTitle>Organization Profile Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateOrgMutation.mutate({
                      name: editName.trim(),
                      description: editDesc.trim(),
                      website: editWebsite.trim() || null,
                    });
                  }}
                >
                  <FormField label="Organization Name" htmlFor="edit-org-name" required>
                    <Input
                      id="edit-org-name"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Description" htmlFor="edit-org-desc">
                    <Textarea
                      id="edit-org-desc"
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Website" htmlFor="edit-org-site">
                    <Input
                      id="edit-org-site"
                      type="url"
                      value={editWebsite}
                      onChange={(e) => setEditWebsite(e.target.value)}
                    />
                  </FormField>
                  <div className="flex justify-end">
                    <Button type="submit" loading={updateOrgMutation.isPending}>
                      Save Organization Details
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        ) : null}
      </Tabs>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
        title="Remove organization member?"
        description={`Remove ${removeTarget?.displayName} from ${org.name}? They will lose challenge management access immediately.`}
        confirmLabel="Remove Member"
        loading={removeMemberMutation.isPending}
        onConfirm={() => {
          if (removeTarget) removeMemberMutation.mutate(removeTarget.userId);
        }}
      />
    </div>
  );
}
