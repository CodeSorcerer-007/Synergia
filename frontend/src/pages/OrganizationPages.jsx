import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Building2, CheckCircle2, FolderKanban, Plus, Trash2, UserPlus } from 'lucide-react';
import { api } from '@/lib/api/client';
import { formatDate } from '@/lib/utils';
import { organizationSchema } from '@/lib/validation/schemas';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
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
} from '@/components/ui/overlay';
import { ErrorState, InlineAlert, PageSkeleton, useToast } from '@/components/feedback/Feedback';

export function CreateOrganizationPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: '',
      slug: '',
      orgType: 'CIVIC',
      description: '',
      website: '',
      visibility: 'PUBLIC',
    },
  });

  const handleNameChange = (e) => {
    const val = e.target.value;
    setValue('name', val);
    const autoSlug = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 60);
    setValue('slug', autoSlug, { shouldValidate: true });
  };

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      const org = await api.post('/organizations', {
        ...values,
        website: values.website || null,
      });
      toast({ title: 'Organization created', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['users', 'me', 'organizations'] });
      navigate(`/org/${org.slug}`, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Could not create organization.');
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[var(--accent)]" /> Register an Organization
          </CardTitle>
          <CardDescription>
            Sponsor challenges, manage a review team, and verify solution outcomes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {serverError && (
            <div className="mb-4">
              <InlineAlert tone="danger" title="Creation failed" description={serverError} />
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="org-name">Organization Name *</Label>
                <Input
                  id="org-name"
                  className="mt-1"
                  value={watch('name')}
                  onChange={handleNameChange}
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-[var(--danger)]">{errors.name.message}</p>
                )}
              </div>
              <div>
                <Label htmlFor="org-slug">URL Slug *</Label>
                <Input id="org-slug" className="mt-1 font-mono" {...register('slug')} />
                {errors.slug && (
                  <p className="mt-1 text-xs text-[var(--danger)]">{errors.slug.message}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Organization Type</Label>
                <Select value={watch('orgType')} onValueChange={(v) => setValue('orgType', v)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONPROFIT">Nonprofit / NGO</SelectItem>
                    <SelectItem value="CIVIC">Civic / Municipal</SelectItem>
                    <SelectItem value="UNIVERSITY">University / Lab</SelectItem>
                    <SelectItem value="COMMUNITY">Community Collective</SelectItem>
                    <SelectItem value="STARTUP">Startup</SelectItem>
                    <SelectItem value="ENTERPRISE">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Directory Visibility</Label>
                <Select
                  value={watch('visibility')}
                  onValueChange={(v) => setValue('visibility', v)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PUBLIC">Public</SelectItem>
                    <SelectItem value="MEMBERS_ONLY">Members only</SelectItem>
                    <SelectItem value="PRIVATE">Private</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="org-website">Website URL</Label>
              <Input
                id="org-website"
                className="mt-1"
                placeholder="https://..."
                {...register('website')}
              />
              {errors.website && (
                <p className="mt-1 text-xs text-[var(--danger)]">{errors.website.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="org-desc">Description &amp; Mission *</Label>
              <Textarea id="org-desc" rows={4} className="mt-1" {...register('description')} />
              {errors.description && (
                <p className="mt-1 text-xs text-[var(--danger)]">{errors.description.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creating…' : 'Create Organization Console'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export function OrgDashboardPage() {
  const { slug } = useParams();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [inviteIdentifier, setInviteIdentifier] = useState('');
  const [inviteRole, setInviteRole] = useState('CHALLENGE_MANAGER');

  const orgQuery = useQuery({
    queryKey: ['organizations', 'slug', slug],
    queryFn: () => api.get(`/organizations/${slug}`),
  });

  const org = orgQuery.data;

  const dashboardQuery = useQuery({
    queryKey: ['organizations', org?.id, 'dashboard'],
    queryFn: () => api.get(`/organizations/${org.id}/dashboard`),
    enabled: Boolean(org?.id && org?.myRole),
  });

  const challengesQuery = useQuery({
    queryKey: ['organizations', org?.id, 'challenges'],
    queryFn: () => api.get(`/organizations/${org.id}/challenges`),
    enabled: Boolean(org?.id),
  });

  const workspacesQuery = useQuery({
    queryKey: ['organizations', org?.id, 'workspaces'],
    queryFn: () => api.get(`/organizations/${org.id}/workspaces`),
    enabled: Boolean(org?.id && org?.myRole),
  });

  const membersQuery = useQuery({
    queryKey: ['organizations', org?.id, 'members'],
    queryFn: () => api.get(`/organizations/${org.id}/members`),
    enabled: Boolean(org?.id && org?.myRole),
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      api.post(`/organizations/${org.id}/invitations`, {
        identifier: inviteIdentifier.trim(),
        role: inviteRole,
      }),
    onSuccess: (res) => {
      toast({
        title: 'Invitation sent',
        description: res.acceptToken ? `Dev invite token: ${res.acceptToken}` : undefined,
        variant: 'success',
      });
      setInviteIdentifier('');
      qc.invalidateQueries({ queryKey: ['organizations', org.id, 'members'] });
    },
    onError: (err) =>
      toast({ title: 'Invite failed', description: err.message, variant: 'danger' }),
  });

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }) =>
      api.patch(`/organizations/${org.id}/members/${userId}`, { role }),
    onSuccess: () => {
      toast({ title: 'Member role updated', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['organizations', org.id, 'members'] });
    },
    onError: (err) =>
      toast({ title: 'Role update failed', description: err.message, variant: 'danger' }),
  });

  const removeMutation = useMutation({
    mutationFn: (userId) => api.delete(`/organizations/${org.id}/members/${userId}`),
    onSuccess: () => {
      toast({ title: 'Member removed', variant: 'info' });
      qc.invalidateQueries({ queryKey: ['organizations', org.id, 'members'] });
    },
    onError: (err) =>
      toast({ title: 'Remove failed', description: err.message, variant: 'danger' }),
  });

  if (orgQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <PageSkeleton cards={4} />
      </div>
    );
  }

  if (orgQuery.isError || !org?.myRole) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ErrorState
          message={
            orgQuery.error?.message ||
            'Organization console access requires membership in this organization.'
          }
        />
      </div>
    );
  }

  const dash = dashboardQuery.data;
  const challenges = challengesQuery.data ?? [];
  const workspaces = workspacesQuery.data ?? [];
  const members = membersQuery.data ?? [];
  const canAdminMembers = org.myRole === 'OWNER' || org.myRole === 'ADMIN';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{org.orgType}</Badge>
            <Badge variant="accent">Your Role: {org.myRole}</Badge>
            {org.verificationStatus === 'VERIFIED' && (
              <Badge variant="success" className="gap-1">
                <CheckCircle2 className="h-3 w-3" /> Verified
              </Badge>
            )}
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text)]">
            {org.name} Console
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Manage published challenges, review applicant funnels, oversee team workspaces, and
            coordinate org members.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link to={`/organizations/${org.slug}`}>Public Profile</Link>
          </Button>
          <Button asChild>
            <Link to={`/org/${org.slug}/challenges/new`}>
              <Plus className="h-4 w-4" /> Publish New Challenge
            </Link>
          </Button>
        </div>
      </div>

      {dash && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-[var(--text-muted)]">Published Challenges</p>
              <p className="mt-1 text-2xl font-bold">{dash.publishedChallenges}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-[var(--text-muted)]">Awaiting App Review</p>
              <p className="mt-1 text-2xl font-bold text-[var(--accent)]">
                {dash.awaitingReviewApplications}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-[var(--text-muted)]">Active Workspaces</p>
              <p className="mt-1 text-2xl font-bold">{dash.activeWorkspaces}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-[var(--text-muted)]">Awaiting Evaluation</p>
              <p className="mt-1 text-2xl font-bold">{dash.awaitingEvaluationSubmissions}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {dash?.applicationFunnel?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Application Funnel Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dash.applicationFunnel}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <Tooltip />
                <Bar dataKey="count" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Organization Challenges</CardTitle>
        </CardHeader>
        <CardContent>
          {!challenges.length ? (
            <p className="text-sm text-[var(--text-muted)]">No challenges created yet.</p>
          ) : (
            <div className="space-y-3">
              {challenges.map((ch) => (
                <div
                  key={ch.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={statusToBadgeVariant(ch.status)}>{ch.status}</Badge>
                      <span className="text-xs text-[var(--text-muted)]">
                        {ch.categoryName} · {ch.difficulty}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-semibold text-[var(--text)]">
                      <Link to={`/challenges/${ch.slug}`} className="hover:text-[var(--accent)]">
                        {ch.title}
                      </Link>
                    </h3>
                    {ch.dueAt && (
                      <p className="text-xs text-[var(--text-muted)]">Due {formatDate(ch.dueAt)}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" asChild>
                      <Link to={`/org/${org.slug}/challenges/${ch.id}/applications`}>
                        Applications
                      </Link>
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <Link to={`/org/${org.slug}/challenges/${ch.id}/edit`}>Edit / Lifecycle</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FolderKanban className="h-4 w-4 text-[var(--accent)]" /> Active Challenge Workspaces
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!workspaces.length ? (
              <p className="text-sm text-[var(--text-muted)]">
                Workspaces appear once teams are formed from accepted applicants.
              </p>
            ) : (
              <div className="space-y-2.5">
                {workspaces.map((w) => (
                  <Link
                    key={w.workspaceId}
                    to={`/workspaces/${w.workspaceId}`}
                    className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3 hover:border-[var(--accent)]"
                  >
                    <div>
                      <p className="font-semibold text-sm text-[var(--text)]">{w.workspaceTitle}</p>
                      <p className="text-xs text-[var(--text-muted)]">{w.challengeTitle}</p>
                    </div>
                    <Badge variant={statusToBadgeVariant(w.status)}>{w.status}</Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserPlus className="h-4 w-4 text-[var(--accent)]" /> Members &amp; Governance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {canAdminMembers && (
              <form
                className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (inviteIdentifier.trim()) inviteMutation.mutate();
                }}
              >
                <Input
                  placeholder="Email or username"
                  className="flex-1 min-w-[160px]"
                  value={inviteIdentifier}
                  onChange={(e) => setInviteIdentifier(e.target.value)}
                />
                <div className="w-44">
                  <Select value={inviteRole} onValueChange={setInviteRole}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CHALLENGE_MANAGER">Challenge Manager</SelectItem>
                      <SelectItem value="ADMIN">Admin</SelectItem>
                      <SelectItem value="MEMBER">Member</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="submit"
                  size="sm"
                  disabled={!inviteIdentifier.trim() || inviteMutation.isPending}
                >
                  Invite
                </Button>
              </form>
            )}

            <div className="space-y-2.5">
              {members.map((m) => (
                <div
                  key={m.memberId}
                  className="flex flex-wrap items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <p className="font-medium text-[var(--text)]">
                      {m.displayName}{' '}
                      <span className="text-xs text-[var(--text-muted)]">@{m.username}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {canAdminMembers && m.role !== 'OWNER' ? (
                      <>
                        <Select
                          value={m.role}
                          onValueChange={(role) => roleMutation.mutate({ userId: m.userId, role })}
                        >
                          <SelectTrigger className="h-8 w-40 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {org.myRole === 'OWNER' && <SelectItem value="OWNER">Owner</SelectItem>}
                            <SelectItem value="ADMIN">Admin</SelectItem>
                            <SelectItem value="CHALLENGE_MANAGER">Challenge Manager</SelectItem>
                            <SelectItem value="MEMBER">Member</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove ${m.displayName}`}
                          onClick={() => removeMutation.mutate(m.userId)}
                        >
                          <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                        </Button>
                      </>
                    ) : (
                      <Badge variant="outline">{m.role}</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
