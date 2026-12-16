import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, UserCheck } from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { FormField, Input, SelectNative, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ProgressBar,
  Switch,
} from '@/components/ui/primitives';
import { ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { humanizeToken } from '@/lib/formatters';
import { SettingsNav } from '@/pages/settings/SettingsNav';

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
  const [timezone, setTimezone] = useState('Asia/Kolkata');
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
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');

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
      setTimezone(m.timezone || 'Asia/Kolkata');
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

              <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    Portfolio &amp; Reference Links
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Add GitHub, personal site, paper, or project demo URLs (http/https).
                  </p>
                </div>

                {links.length > 0 ? (
                  <div className="space-y-2">
                    {links.map((lk, idx) => (
                      <div
                        key={`${lk.label}-${lk.url}-${idx}`}
                        className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-[var(--text-primary)] truncate">
                            {lk.label}
                          </p>
                          <p className="font-mono text-[11px] text-[var(--text-muted)] truncate">
                            {lk.url}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          aria-label={`Remove ${lk.label} link`}
                          onClick={() =>
                            setLinks((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" aria-hidden="true" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : null}

                {links.length < 6 ? (
                  <div className="grid gap-2 sm:grid-cols-12 items-end">
                    <div className="sm:col-span-4">
                      <FormField label="Link Label" htmlFor="prof-link-label">
                        <Input
                          id="prof-link-label"
                          value={newLinkLabel}
                          onChange={(e) => setNewLinkLabel(e.target.value)}
                          placeholder="e.g. GitHub"
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-6">
                      <FormField label="URL" htmlFor="prof-link-url">
                        <Input
                          id="prof-link-url"
                          type="url"
                          value={newLinkUrl}
                          onChange={(e) => setNewLinkUrl(e.target.value)}
                          placeholder="https://github.com/username"
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full"
                        disabled={!newLinkLabel.trim() || !newLinkUrl.trim()}
                        onClick={() => {
                          const label = newLinkLabel.trim();
                          const url = newLinkUrl.trim();
                          if (!/^https?:\/\//i.test(url)) {
                            notify({
                              title: 'Invalid URL',
                              description: 'Portfolio links must start with http:// or https://.',
                              tone: 'warning',
                            });
                            return;
                          }
                          setLinks((prev) => [...prev, { label, url }]);
                          setNewLinkLabel('');
                          setNewLinkUrl('');
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="space-y-3 border-t border-[var(--border-hairline)] pt-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">
                      Show availability on public profile
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Display your weekly hours and availability badge to visitors.
                    </p>
                  </div>
                  <Switch
                    checked={showAvailability}
                    onCheckedChange={setShowAvailability}
                    aria-label="Show availability on public profile"
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">
                      Show portfolio links on public profile
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Let visitors open your external reference and repository links.
                    </p>
                  </div>
                  <Switch
                    checked={showLinks}
                    onCheckedChange={setShowLinks}
                    aria-label="Show portfolio links on public profile"
                  />
                </div>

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
