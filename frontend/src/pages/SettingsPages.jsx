import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CheckCheck,
  Download,
  KeyRound,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { FormField, Input, PasswordInput, SelectNative, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ProgressBar,
  Switch,
} from '@/components/ui/primitives';
import { ConfirmDialog, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/overlay';
import {
  EmptyState,
  ErrorState,
  InlineAlert,
  PageSkeleton,
  useToast,
} from '@/components/feedback/Feedback';
import { formatDateTime, humanizeToken } from '@/lib/formatters';

function SettingsNav({ active }) {
  const items = [
    { key: 'profile', label: 'Builder Profile & Skills', to: '/settings/profile' },
    { key: 'account', label: 'Security & Account', to: '/settings/account' },
    { key: 'notifications', label: 'Notifications', to: '/notifications' },
  ];
  return (
    <nav
      aria-label="Settings sections"
      className="flex flex-wrap gap-2 border-b border-[var(--border-hairline)] pb-4"
    >
      {items.map((item) => (
        <Link
          key={item.key}
          to={item.to}
          className={`rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium transition-colors ${
            active === item.key
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function ProfileSettingsPage() {
  const { refreshMe } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const meQuery = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () => api.get('/users/me'),
  });

  const skillsQuery = useQuery({
    queryKey: ['taxonomy', 'skills'],
    queryFn: () => api.get('/taxonomy/skills'),
    staleTime: 10 * 60_000,
  });

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [headline, setHeadline] = useState('');
  const [biography, setBiography] = useState('');
  const [availability, setAvailability] = useState('AVAILABLE');
  const [weeklyHours, setWeeklyHours] = useState(10);
  const [experienceLevel, setExperienceLevel] = useState('INTERMEDIATE');
  const [timezone, setTimezone] = useState('UTC');
  const [location, setLocation] = useState('');
  const [visibility, setVisibility] = useState('PUBLIC');
  const [showAvailability, setShowAvailability] = useState(true);
  const [showLinks, setShowLinks] = useState(true);
  const [matchingOptOut, setMatchingOptOut] = useState(false);
  const [preferredRolesText, setPreferredRolesText] = useState('');
  const [interestsText, setInterestsText] = useState('');
  const [skills, setSkills] = useState([]);
  const [links, setLinks] = useState([]);
  const [hydrated, setHydrated] = useState(false);

  const [addSkillSlug, setAddSkillSlug] = useState('');
  const [addSkillProf, setAddSkillProf] = useState('INTERMEDIATE');
  const [addSkillYears, setAddSkillYears] = useState(2);

  useEffect(() => {
    if (meQuery.data && !hydrated) {
      const m = meQuery.data;
      setDisplayName(m.displayName || '');
      setUsername(m.username || '');
      setHeadline(m.headline || '');
      setBiography(m.biography || '');
      setAvailability(m.availability || 'AVAILABLE');
      setWeeklyHours(m.weeklyHours ?? 10);
      setExperienceLevel(m.experienceLevel || 'INTERMEDIATE');
      setTimezone(m.timezone || 'UTC');
      setLocation(m.location || '');
      setVisibility(m.visibility || 'PUBLIC');
      setShowAvailability(m.showAvailability ?? true);
      setShowLinks(m.showLinks ?? true);
      setMatchingOptOut(Boolean(m.matchingOptOut));
      setPreferredRolesText((m.preferredRoles || []).join(', '));
      setInterestsText((m.interests || []).join(', '));
      setSkills(
        (m.skills || []).map((s) => ({
          skillSlug: s.slug,
          name: s.name,
          proficiency: s.proficiency || 'INTERMEDIATE',
          yearsExperience: s.yearsExperience ?? 1,
          evidenceNote: s.evidenceNote || '',
        }))
      );
      setLinks((m.portfolioLinks || []).map((l) => ({ label: l.label, url: l.url })));
      setHydrated(true);
    }
  }, [meQuery.data, hydrated]);

  const updateMutation = useMutation({
    mutationFn: (payload) => api.patch('/users/me', payload),
    onSuccess: async () => {
      notify({ title: 'Profile updated', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['builder', 'dashboard'] });
      await refreshMe().catch(() => {});
    },
    onError: (err) => {
      notify({ title: 'Could not save profile', description: err.message, tone: 'danger' });
    },
  });

  if (meQuery.isLoading) {
    return (
      <div className="synergia-container py-10">
        <PageSkeleton rows={4} />
      </div>
    );
  }

  if (meQuery.isError) {
    return (
      <div className="synergia-container py-10">
        <ErrorState message={meQuery.error?.message} onRetry={() => meQuery.refetch()} />
      </div>
    );
  }

  const m = meQuery.data;
  const taxonomySkills = Array.isArray(skillsQuery.data) ? skillsQuery.data : [];
  const pct = m?.profileCompletion?.completionPercent || 0;

  return (
    <div className="synergia-container py-10 space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Builder Profile &amp; Skills
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Configure availability, deterministic matching inputs, skills, and public portfolio
            links.
          </p>
        </div>
        {m?.username ? (
          <Button asChild variant="outline" size="sm">
            <Link to={`/builders/${m.username}`}>
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              View Public Profile
            </Link>
          </Button>
        ) : null}
      </header>

      <SettingsNav active="profile" />

      <div className="grid gap-8 lg:grid-cols-12">
        <form
          className="lg:col-span-8 space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate({
              displayName: displayName.trim(),
              username: username.trim().toLowerCase(),
              headline: headline.trim(),
              biography: biography.trim(),
              availability,
              weeklyHours: Number(weeklyHours) || 0,
              experienceLevel,
              timezone: timezone.trim(),
              location: location.trim(),
              visibility,
              showAvailability,
              showLinks,
              matchingOptOut,
              preferredRoles: preferredRolesText
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean)
                .slice(0, 8),
              interests: interestsText
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean)
                .slice(0, 12),
              skills: skills.map((s) => ({
                skillSlug: s.skillSlug,
                proficiency: s.proficiency,
                yearsExperience: Number(s.yearsExperience) || 0,
                evidenceNote: s.evidenceNote || '',
              })),
              portfolioLinks: links.filter((l) => l.label.trim() && l.url.trim()),
            });
          }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Identity &amp; Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Display Name" htmlFor="prof-name" required>
                  <Input
                    id="prof-name"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </FormField>
                <FormField label="Username" htmlFor="prof-username" required>
                  <Input
                    id="prof-username"
                    required
                    className="font-mono"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </FormField>
              </div>

              <FormField label="Headline" htmlFor="prof-headline">
                <Input
                  id="prof-headline"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Systems Engineer focusing on resilient civic tools"
                />
              </FormField>

              <FormField label="Biography" htmlFor="prof-bio">
                <Textarea
                  id="prof-bio"
                  value={biography}
                  onChange={(e) => setBiography(e.target.value)}
                  placeholder="Share domain experience, field engineering background, or research focus..."
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-4">
                <FormField label="Availability" htmlFor="prof-avail">
                  <SelectNative
                    id="prof-avail"
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                  >
                    <option value="AVAILABLE">Available</option>
                    <option value="LIMITED">Limited</option>
                    <option value="UNAVAILABLE">Unavailable</option>
                  </SelectNative>
                </FormField>
                <FormField label="Weekly Hours" htmlFor="prof-hours">
                  <Input
                    id="prof-hours"
                    type="number"
                    min={0}
                    max={80}
                    value={weeklyHours}
                    onChange={(e) => setWeeklyHours(e.target.value)}
                  />
                </FormField>
                <FormField label="Experience" htmlFor="prof-exp">
                  <SelectNative
                    id="prof-exp"
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                  >
                    <option value="ENTRY">Entry</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="SENIOR">Senior</option>
                    <option value="PRINCIPAL">Principal</option>
                  </SelectNative>
                </FormField>
                <FormField label="Timezone" htmlFor="prof-tz">
                  <Input
                    id="prof-tz"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                  />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Preferred Roles (comma separated)" htmlFor="prof-roles">
                  <Input
                    id="prof-roles"
                    value={preferredRolesText}
                    onChange={(e) => setPreferredRolesText(e.target.value)}
                    placeholder="Backend Architect, Field QA"
                  />
                </FormField>
                <FormField label="Interests (comma separated)" htmlFor="prof-interests">
                  <Input
                    id="prof-interests"
                    value={interestsText}
                    onChange={(e) => setInterestsText(e.target.value)}
                    placeholder="Climate Telemetry, Public Health"
                  />
                </FormField>
              </div>
            </CardContent>
          </Card>

          {/* Skills Manager */}
          <Card>
            <CardHeader>
              <CardTitle>Verified Skills Inventory</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {skills.length > 0 ? (
                <div className="space-y-2">
                  {skills.map((sk) => (
                    <div
                      key={sk.skillSlug}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {sk.name || humanizeToken(sk.skillSlug)}
                        </span>
                        <span className="ml-2 text-[var(--text-muted)]">
                          {humanizeToken(sk.proficiency)} · {sk.yearsExperience} yrs
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        aria-label={`Remove ${sk.skillSlug}`}
                        onClick={() =>
                          setSkills((prev) => prev.filter((x) => x.skillSlug !== sk.skillSlug))
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : null}

              {taxonomySkills.length > 0 ? (
                <div className="flex flex-wrap items-end gap-2 border-t border-[var(--border-hairline)] pt-3">
                  <div className="flex-1 min-w-[160px]">
                    <FormField label="Add Skill" htmlFor="add-skill-select">
                      <SelectNative
                        id="add-skill-select"
                        value={addSkillSlug}
                        onChange={(e) => setAddSkillSlug(e.target.value)}
                      >
                        <option value="">Select skill...</option>
                        {taxonomySkills
                          .filter((ts) => !skills.some((s) => s.skillSlug === ts.slug))
                          .map((ts) => (
                            <option key={ts.slug} value={ts.slug}>
                              {ts.name} ({ts.category})
                            </option>
                          ))}
                      </SelectNative>
                    </FormField>
                  </div>
                  <div className="w-36">
                    <FormField label="Proficiency" htmlFor="add-skill-prof">
                      <SelectNative
                        id="add-skill-prof"
                        value={addSkillProf}
                        onChange={(e) => setAddSkillProf(e.target.value)}
                      >
                        <option value="BEGINNER">Beginner</option>
                        <option value="INTERMEDIATE">Intermediate</option>
                        <option value="ADVANCED">Advanced</option>
                        <option value="EXPERT">Expert</option>
                      </SelectNative>
                    </FormField>
                  </div>
                  <div className="w-20">
                    <FormField label="Years" htmlFor="add-skill-yrs">
                      <Input
                        id="add-skill-yrs"
                        type="number"
                        min={0}
                        max={60}
                        value={addSkillYears}
                        onChange={(e) => setAddSkillYears(e.target.value)}
                      />
                    </FormField>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!addSkillSlug}
                    onClick={() => {
                      const found = taxonomySkills.find((ts) => ts.slug === addSkillSlug);
                      if (!found) return;
                      setSkills((prev) => [
                        ...prev,
                        {
                          skillSlug: found.slug,
                          name: found.name,
                          proficiency: addSkillProf,
                          yearsExperience: Number(addSkillYears) || 1,
                          evidenceNote: '',
                        },
                      ]);
                      setAddSkillSlug('');
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Skill
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Privacy & Portfolio Links */}
          <Card>
            <CardHeader>
              <CardTitle>Visibility &amp; Matching Privacy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Profile Visibility" htmlFor="prof-vis">
                  <SelectNative
                    id="prof-vis"
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value)}
                  >
                    <option value="PUBLIC">Public</option>
                    <option value="MEMBERS_ONLY">Signed-In Members Only</option>
                    <option value="PRIVATE">Private</option>
                  </SelectNative>
                </FormField>
                <FormField label="Location (optional)" htmlFor="prof-loc">
                  <Input
                    id="prof-loc"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City or region"
                  />
                </FormField>
              </div>

              <div className="space-y-3 border-t border-[var(--border-hairline)] pt-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">
                      Opt out of deterministic builder matching
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Hide your profile from organization recommended-builder queries.
                    </p>
                  </div>
                  <Switch
                    checked={matchingOptOut}
                    onCheckedChange={setMatchingOptOut}
                    aria-label="Opt out of builder matching"
                  />
                </div>
              </div>

              <div className="flex justify-end border-t border-[var(--border-hairline)] pt-4">
                <Button type="submit" size="lg" loading={updateMutation.isPending}>
                  Save Profile Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>

        <aside className="lg:col-span-4 space-y-4 h-fit">
          <Card>
            <CardHeader>
              <CardTitle>Profile Readiness ({pct}%)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <ProgressBar value={pct} label="Profile readiness" />
              <ul className="space-y-1.5 pt-2 text-xs">
                {(m?.profileCompletion?.steps || []).map((st) => (
                  <li
                    key={st.key}
                    className="flex items-center justify-between text-[var(--text-secondary)]"
                  >
                    <span>{st.label}</span>
                    <Badge variant={st.completed ? 'success' : 'outline'}>
                      {st.completed ? 'Done' : 'Pending'}
                    </Badge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export function AccountSettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { notify } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [rotatePassword, setRotatePassword] = useState('');
  const [rotatedCodes, setRotatedCodes] = useState(null);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  const changePwdMutation = useMutation({
    mutationFn: (payload) => api.post('/auth/change-password', payload),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      notify({ title: 'Password updated cleanly', tone: 'success' });
    },
    onError: (err) =>
      notify({ title: 'Password update failed', description: err.message, tone: 'danger' }),
  });

  const rotateCodesMutation = useMutation({
    mutationFn: (payload) => api.post('/auth/recovery-codes/rotate', payload),
    onSuccess: (res) => {
      setRotatePassword('');
      setRotatedCodes(res.recoveryCodes || []);
      notify({ title: 'New 8 recovery codes generated', tone: 'success' });
    },
    onError: (err) =>
      notify({ title: 'Rotation failed', description: err.message, tone: 'danger' }),
  });

  const deactivateMutation = useMutation({
    mutationFn: () => api.post('/users/me/deactivate'),
    onSuccess: async () => {
      setDeactivateOpen(false);
      await logout();
      notify({ title: 'Account deactivated', tone: 'info' });
      navigate('/');
    },
    onError: (err) =>
      notify({ title: 'Deactivation failed', description: err.message, tone: 'danger' }),
  });

  const handleExportData = async () => {
    try {
      const data = await api.get('/users/me/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `synergia-export-${user?.username || 'account'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify({ title: 'Personal data JSON exported', tone: 'success' });
    } catch (err) {
      notify({ title: 'Export failed', description: err.message, tone: 'danger' });
    }
  };

  return (
    <div className="synergia-container py-10 max-w-4xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Account &amp; Security Settings
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manage your password, single-use recovery codes, personal data portability, and account
          lifecycle.
        </p>
      </header>

      <SettingsNav active="account" />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                changePwdMutation.mutate({ currentPassword, newPassword });
              }}
            >
              <FormField label="Current Password" htmlFor="sec-cur-pwd" required>
                <PasswordInput
                  id="sec-cur-pwd"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </FormField>
              <FormField
                label="New Password"
                htmlFor="sec-new-pwd"
                required
                hint="Minimum 10 characters."
              >
                <PasswordInput
                  id="sec-new-pwd"
                  required
                  minLength={10}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </FormField>
              <Button type="submit" loading={changePwdMutation.isPending}>
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rotate Recovery Codes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Remaining single-use codes:{' '}
              <strong className="font-mono text-[var(--text-primary)]">
                {user?.remainingRecoveryCodes ?? '—'}
              </strong>
              . Generating new codes invalidates previous unused codes immediately.
            </p>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                rotateCodesMutation.mutate({ currentPassword: rotatePassword });
              }}
            >
              <FormField label="Confirm Current Password" htmlFor="sec-rot-pwd" required>
                <PasswordInput
                  id="sec-rot-pwd"
                  required
                  value={rotatePassword}
                  onChange={(e) => setRotatePassword(e.target.value)}
                />
              </FormField>
              <Button type="submit" variant="outline" loading={rotateCodesMutation.isPending}>
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Generate Fresh Recovery Codes
              </Button>
            </form>

            {rotatedCodes ? (
              <div className="grid grid-cols-2 gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 font-mono text-xs">
                {rotatedCodes.map((c) => (
                  <div key={c} className="rounded bg-[var(--bg-surface)] px-2 py-1 text-center">
                    {c}
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Data Portability &amp; Deactivation</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Download account JSON snapshot or deactivate access
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Exports profile details, skills, preferences, and links in structured JSON.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleExportData}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export Personal JSON
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => setDeactivateOpen(true)}
            >
              Deactivate Account
            </Button>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        title="Deactivate your SYNERGIA account?"
        description="Your active sessions will terminate immediately and your profile will no longer be visible. Published public impact records retain factual attribution."
        confirmLabel="Confirm Deactivation"
        loading={deactivateMutation.isPending}
        onConfirm={() => deactivateMutation.mutate()}
      />
    </div>
  );
}

export function NotificationsPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [unreadOnly, setUnreadOnly] = useState(false);

  const feedQuery = useQuery({
    queryKey: ['notifications', 'feed', unreadOnly],
    queryFn: () => api.get(`/notifications?unreadOnly=${unreadOnly}&size=25`),
  });

  const prefsQuery = useQuery({
    queryKey: ['notifications', 'prefs'],
    queryFn: () => api.get('/notifications/preferences'),
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => api.post(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: () => {
      notify({ title: 'All notifications marked read', tone: 'info' });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const updatePrefMutation = useMutation({
    mutationFn: (payload) => api.patch('/notifications/preferences', payload),
    onSuccess: () => {
      notify({ title: 'Preferences saved', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'prefs'] });
    },
    onError: (err) =>
      notify({ title: 'Could not update preference', description: err.message, tone: 'danger' }),
  });

  const feed = feedQuery.data?.notifications?.content || [];
  const prefs = prefsQuery.data || [];

  return (
    <div className="synergia-container py-10 max-w-4xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Notifications &amp; Delivery Preferences
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Real-time alerts for workspace mentions, application clarifications, and rubric reviews.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={markAllMutation.isPending}
          onClick={() => markAllMutation.mutate()}
        >
          <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Mark all read
        </Button>
      </header>

      <SettingsNav active="notifications" />

      <Tabs defaultValue="inbox">
        <TabsList>
          <TabsTrigger value="inbox">
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            Inbox ({feedQuery.data?.unreadCount || 0} unread)
          </TabsTrigger>
          <TabsTrigger value="prefs">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Preferences
          </TabsTrigger>
        </TabsList>

        <TabsContent value="inbox" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setUnreadOnly(false)}
                className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  !unreadOnly
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                All Alerts
              </button>
              <button
                type="button"
                onClick={() => setUnreadOnly(true)}
                className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  unreadOnly
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                Unread Only
              </button>
            </div>
          </div>

          {feedQuery.isLoading ? (
            <PageSkeleton rows={2} />
          ) : feed.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-5 w-5" aria-hidden="true" />}
              title={unreadOnly ? 'No unread notifications' : 'Your notification inbox is empty'}
              description="Updates from applications, workspaces, and challenge evaluations appear here."
            />
          ) : (
            <Card>
              <div className="divide-y divide-[var(--border-hairline)]">
                {feed.map((n) => (
                  <div
                    key={n.id}
                    className={`flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
                      !n.readAt ? 'bg-[var(--accent-soft)]/30' : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {!n.readAt ? (
                          <span
                            className="h-2 w-2 rounded-full bg-[var(--accent)]"
                            aria-label="Unread"
                          />
                        ) : null}
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {n.title}
                        </p>
                        <Badge variant="outline">{humanizeToken(n.category)}</Badge>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">{n.body}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {formatDateTime(n.createdAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {n.actionUrl ? (
                        <Button asChild size="xs" variant="outline">
                          <Link to={n.actionUrl}>Open</Link>
                        </Button>
                      ) : null}
                      {!n.readAt ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          onClick={() => markReadMutation.mutate(n.id)}
                        >
                          Mark read
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="prefs">
          <Card>
            <CardHeader>
              <CardTitle>Notification Category Channels</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--border-hairline)]">
              {prefs.map((p) => (
                <div
                  key={p.category}
                  className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0 text-sm"
                >
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">
                      {humanizeToken(p.category)}
                    </p>
                  </div>
                  <div className="flex items-center gap-6 text-xs">
                    <label className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <span>In-App</span>
                      <Switch
                        checked={p.inAppEnabled}
                        onCheckedChange={(checked) =>
                          updatePrefMutation.mutate({
                            category: p.category,
                            inAppEnabled: checked,
                            emailEnabled: p.emailEnabled,
                          })
                        }
                      />
                    </label>
                    <label className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <span>Email</span>
                      <Switch
                        checked={p.emailEnabled}
                        onCheckedChange={(checked) =>
                          updatePrefMutation.mutate({
                            category: p.category,
                            inAppEnabled: p.inAppEnabled,
                            emailEnabled: checked,
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
              ))}
              {prefs.length === 0 ? (
                <InlineAlert
                  tone="info"
                  title="Default channels active"
                  description="All security, clarification, and workspace notifications are enabled."
                />
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
