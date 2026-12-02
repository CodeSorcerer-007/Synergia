import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Check, Download, KeyRound, Plus, ShieldAlert, Trash2, User } from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { formatDate } from '@/lib/utils';
import { changePasswordSchema, profileSchema } from '@/lib/validation/schemas';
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

export function ProfileSettingsPage() {
  const { refreshUser } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [selectedSkills, setSelectedSkills] = useState([]);
  const [skillPick, setSkillPick] = useState('');
  const [skillProf, setSkillProf] = useState('INTERMEDIATE');
  const [interestsText, setInterestsText] = useState('');
  const [rolesText, setRolesText] = useState('');
  const [portfolioLinks, setPortfolioLinks] = useState([]);

  const meQuery = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () => api.get('/users/me'),
  });

  const skillsCatalogQuery = useQuery({
    queryKey: ['taxonomy', 'skills'],
    queryFn: () => api.get('/taxonomy/skills', { skipAuthRefresh: true }),
    staleTime: 10 * 60_000,
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: '',
      headline: '',
      biography: '',
      availability: 'AVAILABLE',
      weeklyHours: 10,
      timezone: 'UTC',
      location: '',
      experienceLevel: 'INTERMEDIATE',
      visibility: 'PUBLIC',
      showAvailability: true,
      showLinks: true,
      matchingOptOut: false,
    },
  });

  useEffect(() => {
    const me = meQuery.data;
    if (!me) return;
    reset({
      displayName: me.displayName || '',
      headline: me.headline || '',
      biography: me.biography || '',
      availability: me.availability || 'AVAILABLE',
      weeklyHours: me.weeklyHours ?? 10,
      timezone: me.timezone || 'UTC',
      location: me.location || '',
      experienceLevel: me.experienceLevel || 'INTERMEDIATE',
      visibility: me.visibility || 'PUBLIC',
      showAvailability: Boolean(me.showAvailability),
      showLinks: Boolean(me.showLinks),
      matchingOptOut: Boolean(me.matchingOptOut),
    });
    setSelectedSkills(
      (me.skills || []).map((s) => ({
        skillSlug: s.slug,
        name: s.name,
        proficiency: s.proficiency || 'INTERMEDIATE',
        yearsExperience: s.yearsExperience ?? 1,
        evidenceNote: s.evidenceNote || '',
      }))
    );
    setInterestsText((me.interests || []).join(', '));
    setRolesText((me.preferredRoles || []).join(', '));
    setPortfolioLinks(me.portfolioLinks || []);
  }, [meQuery.data, reset]);

  const addSkill = () => {
    if (!skillPick) return;
    if (selectedSkills.some((s) => s.skillSlug === skillPick)) return;
    const found = (skillsCatalogQuery.data || []).find((s) => s.slug === skillPick);
    if (!found) return;
    setSelectedSkills((prev) => [
      ...prev,
      {
        skillSlug: found.slug,
        name: found.name,
        proficiency: skillProf,
        yearsExperience: 2,
        evidenceNote: '',
      },
    ]);
    setSkillPick('');
  };

  const onSubmit = async (values) => {
    try {
      const payload = {
        ...values,
        interests: interestsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        preferredRoles: rolesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        skills: selectedSkills.map(({ skillSlug, proficiency, yearsExperience, evidenceNote }) => ({
          skillSlug,
          proficiency,
          yearsExperience: Number(yearsExperience || 0),
          evidenceNote,
        })),
        portfolioLinks: portfolioLinks.filter((l) => l.label?.trim() && l.url?.trim()),
      };
      await api.patch('/users/me', payload);
      await refreshUser();
      qc.invalidateQueries({ queryKey: ['users', 'me'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast({ title: 'Profile updated', variant: 'success' });
    } catch (err) {
      toast({ title: 'Update failed', description: err.message, variant: 'danger' });
    }
  };

  if (meQuery.isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <PageSkeleton cards={2} />
      </div>
    );
  }

  if (meQuery.isError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ErrorState message={meQuery.error?.message || 'Unable to load profile.'} />
      </div>
    );
  }

  const me = meQuery.data;
  const catalog = skillsCatalogQuery.data ?? [];
  const completion = me.profileCompletion;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
            Builder Profile &amp; Skills
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Manage how challenges match your profile and what is visible on{' '}
            <Link to={`/builders/${me.username}`} className="text-[var(--accent)] hover:underline">
              /builders/{me.username}
            </Link>
            .
          </p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link to="/settings/account">Account &amp; Security →</Link>
        </Button>
      </div>

      {completion && (
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[var(--text)]">Profile Completion</span>
              <strong className="text-[var(--accent)]">{completion.completionPercent}%</strong>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent)]"
                style={{ width: `${completion.completionPercent}%` }}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {completion.steps?.map((st) => (
                <Badge key={st.key} variant={st.completed ? 'success' : 'outline'}>
                  {st.completed ? '✓ ' : ''}
                  {st.label}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="h-4 w-4 text-[var(--accent)]" /> Core Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="prof-name">Display name *</Label>
                <Input
                  id="prof-name"
                  className="mt-1"
                  error={errors.displayName?.message}
                  {...register('displayName')}
                />
                {errors.displayName && (
                  <p className="mt-1 text-xs text-[var(--danger)]">{errors.displayName.message}</p>
                )}
              </div>
              <div>
                <Label htmlFor="prof-headline">Headline</Label>
                <Input
                  id="prof-headline"
                  className="mt-1"
                  placeholder="e.g. Offline-First Systems & Civic Engineer"
                  {...register('headline')}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="prof-bio">Biography</Label>
              <Textarea id="prof-bio" rows={3} className="mt-1" {...register('biography')} />
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <Label>Availability</Label>
                <Select
                  value={watch('availability')}
                  onValueChange={(v) => setValue('availability', v)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AVAILABLE">Available</SelectItem>
                    <SelectItem value="LIMITED">Limited</SelectItem>
                    <SelectItem value="UNAVAILABLE">Unavailable</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="prof-hours">Weekly Hours</Label>
                <Input
                  id="prof-hours"
                  type="number"
                  className="mt-1"
                  {...register('weeklyHours')}
                />
              </div>
              <div>
                <Label>Experience Level</Label>
                <Select
                  value={watch('experienceLevel')}
                  onValueChange={(v) => setValue('experienceLevel', v)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ENTRY">Entry</SelectItem>
                    <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
                    <SelectItem value="SENIOR">Senior</SelectItem>
                    <SelectItem value="PRINCIPAL">Principal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="prof-tz">Timezone</Label>
                <Input id="prof-tz" className="mt-1" {...register('timezone')} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="prof-loc">Location</Label>
                <Input id="prof-loc" className="mt-1" {...register('location')} />
              </div>
              <div>
                <Label htmlFor="prof-roles">Preferred Roles (comma separated)</Label>
                <Input
                  id="prof-roles"
                  className="mt-1"
                  value={rolesText}
                  onChange={(e) => setRolesText(e.target.value)}
                  placeholder="Backend Lead, Systems"
                />
              </div>
              <div>
                <Label htmlFor="prof-int">Interests (comma separated)</Label>
                <Input
                  id="prof-int"
                  className="mt-1"
                  value={interestsText}
                  onChange={(e) => setInterestsText(e.target.value)}
                  placeholder="civic-tech, offline-first"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Verified Skills &amp; Evidence</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <div className="min-w-[200px] flex-1">
                <Select value={skillPick} onValueChange={setSkillPick}>
                  <SelectTrigger aria-label="Choose skill from catalog">
                    <SelectValue placeholder="Choose skill…" />
                  </SelectTrigger>
                  <SelectContent>
                    {catalog.map((s) => (
                      <SelectItem key={s.slug} value={s.slug}>
                        {s.name} ({s.category})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-40">
                <Select value={skillProf} onValueChange={setSkillProf}>
                  <SelectTrigger aria-label="Skill proficiency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BEGINNER">Beginner</SelectItem>
                    <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
                    <SelectItem value="ADVANCED">Advanced</SelectItem>
                    <SelectItem value="EXPERT">Expert</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="button" variant="outline" onClick={addSkill}>
                <Plus className="h-4 w-4" /> Add Skill
              </Button>
            </div>

            {selectedSkills.length > 0 && (
              <div className="space-y-2">
                {selectedSkills.map((sk, idx) => (
                  <div
                    key={sk.skillSlug}
                    className="grid gap-2 sm:grid-cols-12 items-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-2.5"
                  >
                    <div className="sm:col-span-4 text-sm font-medium text-[var(--text)]">
                      {sk.name || sk.skillSlug}{' '}
                      <span className="text-xs text-[var(--text-muted)]">({sk.proficiency})</span>
                    </div>
                    <div className="sm:col-span-7">
                      <Input
                        placeholder="Evidence note (project or verifiable experience)"
                        value={sk.evidenceNote}
                        onChange={(e) =>
                          setSelectedSkills((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, evidenceNote: e.target.value } : item
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${sk.name || sk.skillSlug}`}
                        onClick={() =>
                          setSelectedSkills((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Portfolio Links &amp; Privacy Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {portfolioLinks.map((link, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
                  <div className="sm:col-span-4">
                    <Input
                      placeholder="Label (e.g. GitHub)"
                      value={link.label}
                      onChange={(e) =>
                        setPortfolioLinks((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, label: e.target.value } : item
                          )
                        )
                      }
                    />
                  </div>
                  <div className="sm:col-span-7">
                    <Input
                      placeholder="https://..."
                      value={link.url}
                      onChange={(e) =>
                        setPortfolioLinks((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, url: e.target.value } : item
                          )
                        )
                      }
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setPortfolioLinks((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                    </Button>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setPortfolioLinks((prev) => [...prev, { label: 'Portfolio', url: '' }])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Portfolio Link
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 border-t border-[var(--border)] pt-4">
              <div>
                <Label>Profile Visibility</Label>
                <Select
                  value={watch('visibility')}
                  onValueChange={(v) => setValue('visibility', v)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PUBLIC">Public (anyone)</SelectItem>
                    <SelectItem value="MEMBERS_ONLY">Members only</SelectItem>
                    <SelectItem value="PRIVATE">Private (you &amp; teams)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 text-xs text-[var(--text-muted)] pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="accent-[var(--accent)]"
                    {...register('showAvailability')}
                  />
                  <span>Show weekly availability on public profile</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="accent-[var(--accent)]"
                    {...register('showLinks')}
                  />
                  <span>Show external portfolio links publicly</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="accent-[var(--accent)]"
                    {...register('matchingOptOut')}
                  />
                  <span>Opt out of challenge/builder matching recommendations</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving profile…' : 'Save Profile Changes'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}

export function AccountSettingsPage() {
  const { logout, capabilities } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [rotatePw, setRotatePw] = useState('');
  const [newCodes, setNewCodes] = useState(null);

  const meQuery = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () => api.get('/users/me'),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(changePasswordSchema) });

  const onChangePassword = async (values) => {
    try {
      await api.post('/auth/change-password', values);
      toast({
        title: 'Password updated',
        description: 'Please sign in again with your new password.',
        variant: 'success',
      });
      reset();
      await logout();
      navigate('/login');
    } catch (err) {
      toast({ title: 'Change password failed', description: err.message, variant: 'danger' });
    }
  };

  const rotateMutation = useMutation({
    mutationFn: () => api.post('/auth/recovery-codes/rotate', { currentPassword: rotatePw }),
    onSuccess: (res) => {
      setNewCodes(res.recoveryCodes);
      setRotatePw('');
      toast({ title: 'Recovery codes rotated', variant: 'success' });
    },
    onError: (err) =>
      toast({ title: 'Rotation failed', description: err.message, variant: 'danger' }),
  });

  const resendVerification = async () => {
    try {
      const res = await api.post('/auth/resend-verification');
      toast({
        title: res.emailSent ? 'Verification email sent' : 'Email delivery disabled in local mode',
        variant: 'info',
      });
    } catch (err) {
      toast({ title: 'Resend failed', description: err.message, variant: 'danger' });
    }
  };

  const exportPersonalData = async () => {
    try {
      const data = await api.get('/users/me/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `synergia-export-${meQuery.data?.username || 'account'}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast({ title: 'Export failed', description: err.message, variant: 'danger' });
    }
  };

  const deactivateAccount = async () => {
    if (!window.confirm('Deactivate your account? You will be signed out immediately.')) return;
    try {
      await api.post('/users/me/deactivate');
      await logout();
      navigate('/');
    } catch (err) {
      toast({ title: 'Deactivation failed', description: err.message, variant: 'danger' });
    }
  };

  const me = meQuery.data;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
            Account &amp; Security
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Manage credentials, recovery codes, personal data portability, and account status.
          </p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link to="/settings/profile">← Builder Profile</Link>
        </Button>
      </div>

      {me && (
        <Card>
          <CardContent className="pt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <p className="font-semibold text-[var(--text)]">{me.email}</p>
              <p className="text-xs text-[var(--text-muted)]">
                Role: {me.platformRole} · Remaining recovery codes:{' '}
                <strong>{me.remainingRecoveryCodes}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={me.emailVerified ? 'success' : 'warning'}>
                {me.emailVerified ? 'Email Verified' : 'Unverified Email'}
              </Badge>
              {!me.emailVerified && (
                <Button size="sm" variant="outline" onClick={resendVerification}>
                  Resend Verification {capabilities?.emailEnabled ? '' : '(No-Email Mode)'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Change Password</CardTitle>
            <CardDescription>
              Changing password revokes existing active refresh sessions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onChangePassword)} className="space-y-3">
              <div>
                <Label htmlFor="cp-curr">Current password</Label>
                <Input
                  id="cp-curr"
                  type="password"
                  className="mt-1"
                  {...register('currentPassword')}
                />
                {errors.currentPassword && (
                  <p className="mt-1 text-xs text-[var(--danger)]">
                    {errors.currentPassword.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="cp-new">New password (min 10 chars)</Label>
                <Input id="cp-new" type="password" className="mt-1" {...register('newPassword')} />
                {errors.newPassword && (
                  <p className="mt-1 text-xs text-[var(--danger)]">{errors.newPassword.message}</p>
                )}
              </div>
              <Button type="submit" size="sm" disabled={isSubmitting}>
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4 text-[var(--accent)]" /> Rotate Recovery Codes
            </CardTitle>
            <CardDescription>
              Generate 8 fresh single-use recovery codes (invalidates older unused codes).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="rot-pw">Confirm current password</Label>
              <Input
                id="rot-pw"
                type="password"
                className="mt-1"
                value={rotatePw}
                onChange={(e) => setRotatePw(e.target.value)}
              />
            </div>
            <Button
              size="sm"
              variant="outline"
              disabled={!rotatePw || rotateMutation.isPending}
              onClick={() => rotateMutation.mutate()}
            >
              Rotate 8 Recovery Codes
            </Button>

            {newCodes && (
              <div className="grid grid-cols-2 gap-1.5 rounded bg-[var(--bg)] p-3 font-mono text-xs border border-[var(--accent)]">
                {newCodes.map((c) => (
                  <div key={c}>{c}</div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Data Export &amp; Account Lifecycle</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <Button variant="outline" size="sm" onClick={exportPersonalData}>
            <Download className="h-4 w-4" /> Download Personal Data JSON
          </Button>
          <Button variant="destructive" size="sm" onClick={deactivateAccount}>
            <ShieldAlert className="h-4 w-4" /> Deactivate Account
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export function NotificationsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const feedQuery = useQuery({
    queryKey: ['notifications', 'feed'],
    queryFn: () => api.get('/notifications?size=40'),
  });

  const prefsQuery = useQuery({
    queryKey: ['notifications', 'preferences'],
    queryFn: () => api.get('/notifications/preferences'),
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => api.post(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: () => {
      toast({ title: 'All notifications marked read', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const togglePrefMutation = useMutation({
    mutationFn: (pref) => api.patch('/notifications/preferences', pref),
    onSuccess: () => {
      toast({ title: 'Notification preference updated', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['notifications', 'preferences'] });
    },
  });

  const items = feedQuery.data?.notifications?.content ?? [];
  const prefs = prefsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">Notifications</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Persisted in-app activity feed and channel delivery controls.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={markAllMutation.isPending}
          onClick={() => markAllMutation.mutate()}
        >
          <Check className="h-4 w-4" /> Mark all read
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {feedQuery.isLoading ? (
            <PageSkeleton cards={3} />
          ) : items.length === 0 ? (
            <InlineAlert tone="info" title="You're caught up" description="No notifications yet." />
          ) : (
            items.map((n) => (
              <Card key={n.id} className={n.readAt ? 'opacity-80' : 'border-[var(--accent)]/60'}>
                <CardContent className="pt-4 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant={statusToBadgeVariant(n.category)}>
                        {n.category?.replaceAll('_', ' ')}
                      </Badge>
                      <span className="text-xs text-[var(--text-muted)]">
                        {formatDate(n.createdAt, { includeTime: true })}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-semibold text-sm text-[var(--text)]">{n.title}</h2>
                    <p className="mt-0.5 text-sm text-[var(--text-muted)]">{n.body}</p>
                    {n.actionUrl && (
                      <Link
                        to={n.actionUrl}
                        className="mt-2 inline-block text-xs font-medium text-[var(--accent)] hover:underline"
                      >
                        Open link →
                      </Link>
                    )}
                  </div>
                  {!n.readAt && (
                    <Button size="sm" variant="ghost" onClick={() => markReadMutation.mutate(n.id)}>
                      Mark read
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-4 w-4 text-[var(--accent)]" /> Category Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {prefs.map((p) => (
              <div
                key={p.category}
                className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2 last:border-none"
              >
                <span className="font-medium text-[var(--text)]">
                  {p.category?.replaceAll('_', ' ')}
                </span>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={p.inAppEnabled}
                      className="accent-[var(--accent)]"
                      onChange={(e) =>
                        togglePrefMutation.mutate({
                          category: p.category,
                          inAppEnabled: e.target.checked,
                          emailEnabled: p.emailEnabled,
                        })
                      }
                    />
                    <span>In-App</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={p.emailEnabled}
                      className="accent-[var(--accent)]"
                      onChange={(e) =>
                        togglePrefMutation.mutate({
                          category: p.category,
                          inAppEnabled: p.inAppEnabled,
                          emailEnabled: e.target.checked,
                        })
                      }
                    />
                    <span>Email</span>
                  </label>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
