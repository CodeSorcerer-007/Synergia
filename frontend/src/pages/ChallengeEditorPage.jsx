import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Eye, Plus, Scale, Trash2 } from 'lucide-react';
import { api } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { Checkbox, FormField, Input, SelectNative, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ProgressBar,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import { ConfirmDialog } from '@/components/ui/overlay';
import { InlineAlert, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { humanizeToken } from '@/lib/formatters';

const DEFAULT_CRITERIA = [
  {
    name: 'Problem Fit & Practical Usability',
    description: 'Solves the day-to-day problem within real staff and field limits.',
    maxScore: 10,
    weightPercent: 40,
  },
  {
    name: 'Reliability & Safety',
    description: 'Handles mistakes gracefully, protects privacy, and stays dependable.',
    maxScore: 10,
    weightPercent: 35,
  },
  {
    name: 'Easy Handoff & Documentation',
    description: 'Includes clear setup steps so team members can run it comfortably.',
    maxScore: 10,
    weightPercent: 25,
  },
];

export function ChallengeEditorPage() {
  const { slug, challengeId } = useParams();
  const navigate = useNavigate();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const isEditing = Boolean(challengeId);

  const orgQuery = useQuery({
    queryKey: ['organization', slug],
    queryFn: () => api.get(`/organizations/${slug}`),
  });

  const existingQuery = useQuery({
    queryKey: ['challenge-edit', challengeId],
    queryFn: () => api.get(`/challenges/${challengeId}`),
    enabled: isEditing,
  });

  const categoriesQuery = useQuery({
    queryKey: ['taxonomy', 'categories'],
    queryFn: () => api.get('/taxonomy/categories'),
  });

  const skillsQuery = useQuery({
    queryKey: ['taxonomy', 'skills'],
    queryFn: () => api.get('/taxonomy/skills'),
  });

  const [categorySlug, setCategorySlug] = useState('software-systems');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [desiredOutcome, setDesiredOutcome] = useState('');
  const [constraintsText, setConstraintsText] = useState('');
  const [expectedDeliverables, setExpectedDeliverables] = useState('');
  const [difficulty, setDifficulty] = useState('INTERMEDIATE');
  const [participationMode, setParticipationMode] = useState('TEAM');
  const [maxTeamSize, setMaxTeamSize] = useState(4);
  const [blindEvaluation, setBlindEvaluation] = useState(false);
  const [allowResubmission, setAllowResubmission] = useState(true);
  const [rewardDescription, setRewardDescription] = useState('');
  const [rewardCurrency, setRewardCurrency] = useState('USD');
  const [rewardAmountMajor, setRewardAmountMajor] = useState('');
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [criteria, setCriteria] = useState(DEFAULT_CRITERIA);
  const [hydrated, setHydrated] = useState(false);
  const [lifecycleConfirm, setLifecycleConfirm] = useState(null);
  const [showOptionalSettings, setShowOptionalSettings] = useState(false);

  useEffect(() => {
    if (isEditing && existingQuery.data && !hydrated) {
      const ch = existingQuery.data;
      setCategorySlug(ch.categorySlug || 'software-systems');
      setTitle(ch.title || '');
      setSummary(ch.summary || '');
      setProblemStatement(ch.problemStatement || '');
      setDesiredOutcome(ch.desiredOutcome || '');
      setConstraintsText(ch.constraintsText || '');
      setExpectedDeliverables(ch.expectedDeliverables || '');
      setDifficulty(ch.difficulty || 'INTERMEDIATE');
      setParticipationMode(ch.participationMode || 'TEAM');
      setMaxTeamSize(ch.maxTeamSize || 4);
      setBlindEvaluation(Boolean(ch.blindEvaluation));
      setAllowResubmission(Boolean(ch.allowResubmission));
      setRewardDescription(ch.rewardDescription || '');
      setRewardCurrency(ch.rewardCurrency || 'USD');
      setRewardAmountMajor(
        ch.rewardAmountMinor != null ? String(Math.round(ch.rewardAmountMinor / 100)) : ''
      );
      if (
        ch.constraintsText ||
        ch.blindEvaluation ||
        ch.rewardDescription ||
        ch.rewardAmountMinor
      ) {
        setShowOptionalSettings(true);
      }
      setSelectedSkills((ch.requiredSkills || []).map((s) => s.slug));
      if (ch.evaluationCriteria?.length) {
        setCriteria(
          ch.evaluationCriteria.map((c) => ({
            name: c.name,
            description: c.description || '',
            maxScore: c.maxScore,
            weightPercent: c.weightPercent,
          }))
        );
      }
      setHydrated(true);
    }
  }, [isEditing, existingQuery.data, hydrated]);

  const totalWeight = criteria.reduce((sum, c) => sum + Number(c.weightPercent || 0), 0);

  const applyEvenSplit = () => {
    if (criteria.length === 0) return;
    const base = Math.floor(100 / criteria.length);
    const rem = 100 - base * criteria.length;
    setCriteria((prev) =>
      prev.map((c, idx) => ({ ...c, weightPercent: base + (idx < rem ? 1 : 0) }))
    );
  };

  const rebalanceTo100 = () => {
    if (criteria.length === 0) return;
    const positiveSum = criteria.reduce(
      (sum, c) => sum + Math.max(0, Number(c.weightPercent || 0)),
      0
    );
    if (positiveSum <= 0) {
      applyEvenSplit();
      return;
    }
    const scaled = criteria.map((c) =>
      Math.max(1, Math.round((Math.max(0, Number(c.weightPercent || 0)) / positiveSum) * 100))
    );
    const diff = 100 - scaled.reduce((a, b) => a + b, 0);
    scaled[0] = Math.max(1, scaled[0] + diff);
    setCriteria((prev) => prev.map((c, idx) => ({ ...c, weightPercent: scaled[idx] })));
  };

  const buildPayload = () => ({
    organizationId: orgQuery.data?.id,
    categorySlug,
    title: title.trim(),
    summary: summary.trim(),
    problemStatement: problemStatement.trim(),
    desiredOutcome: desiredOutcome.trim(),
    constraintsText: constraintsText.trim() || null,
    expectedDeliverables: expectedDeliverables.trim(),
    difficulty,
    participationMode,
    visibility: 'PUBLIC',
    blindEvaluation,
    allowResubmission,
    maxTeamSize: Number(maxTeamSize) || 4,
    rewardDescription: rewardDescription.trim() || null,
    rewardCurrency: rewardAmountMajor ? rewardCurrency : null,
    rewardAmountMinor: rewardAmountMajor ? Number(rewardAmountMajor) * 100 : null,
    requiredSkills: selectedSkills.map((s) => ({ skillSlug: s, importance: 'REQUIRED' })),
    evaluationCriteria: criteria.map((c) => ({
      name: c.name.trim(),
      description: c.description?.trim() || '',
      maxScore: Number(c.maxScore) || 10,
      weightPercent: Number(c.weightPercent) || 0,
    })),
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      isEditing
        ? api.patch(`/challenges/${challengeId}`, payload)
        : api.post('/challenges', payload),
    onSuccess: (res) => {
      notify({
        title: isEditing ? 'Challenge brief updated' : 'Challenge draft created',
        tone: 'success',
      });
      queryClient.setQueryData(['challenge-edit', res.id], res);
      queryClient.invalidateQueries({ queryKey: ['challenge-edit', res.id] });
      queryClient.invalidateQueries({ queryKey: ['org-challenges'] });
      if (!isEditing) {
        navigate(`/org/${slug}/challenges/${res.id}/edit`);
      }
    },
    onError: (err) => {
      notify({ title: 'Could not save challenge', description: err.message, tone: 'danger' });
    },
  });

  const lifecycleMutation = useMutation({
    mutationFn: (action) => {
      if (action === 'submit-review') {
        return api.post(`/challenges/${challengeId}/publish`, { submitForReviewOnly: true });
      }
      if (action === 'reopen-draft') {
        return api.post(`/challenges/${challengeId}/reopen-draft`, {});
      }
      return api.post(
        `/challenges/${challengeId}/${action}`,
        action === 'publish' ? { submitForReviewOnly: false } : {}
      );
    },
    onSuccess: (updated, action) => {
      setLifecycleConfirm(null);
      if (updated) {
        queryClient.setQueryData(['challenge-edit', challengeId], updated);
      }
      const message =
        action === 'publish'
          ? 'Challenge published live'
          : action === 'submit-review'
            ? 'Submitted to moderation review queue'
            : action === 'reopen-draft'
              ? 'Challenge returned to draft'
              : `Status updated (${action})`;
      notify({
        title: message,
        tone: 'success',
      });
      queryClient.invalidateQueries({ queryKey: ['challenge-edit', challengeId] });
      queryClient.invalidateQueries({ queryKey: ['org-challenges'] });
    },
    onError: (err) => {
      notify({ title: 'Status action failed', description: err.message, tone: 'danger' });
    },
  });

  if (orgQuery.isLoading || (isEditing && existingQuery.isLoading)) {
    return (
      <div className="synergia-container py-10">
        <PageSkeleton rows={4} />
      </div>
    );
  }

  const ch = existingQuery.data;
  const categories = Array.isArray(categoriesQuery.data) ? categoriesQuery.data : [];
  const skills = Array.isArray(skillsQuery.data) ? skillsQuery.data : [];

  return (
    <div className="synergia-container py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <Link
          to={`/org/${slug}`}
          className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to {orgQuery.data?.name || slug}</span>
        </Link>
        {ch?.slug ? (
          <Button asChild variant="outline" size="xs">
            <Link to={`/challenges/${ch.slug}`}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              View Public Brief
            </Link>
          </Button>
        ) : null}
      </div>

      <header className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {isEditing ? 'Edit Challenge' : 'Create Challenge'}
          </h1>
          {ch ? (
            <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
              <span>Status:</span>
              <Badge variant={statusToBadgeVariant(ch.status)}>{humanizeToken(ch.status)}</Badge>
            </div>
          ) : (
            <p className="text-sm text-[var(--text-secondary)]">
              Describe the problem clearly in plain words, choose how you&apos;ll score finished
              work, and save a draft before going live.
            </p>
          )}
        </div>

        {isEditing && ch ? (
          <div className="flex flex-wrap items-center gap-2">
            {ch.status === 'DRAFT' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={lifecycleMutation.isPending}
                onClick={() => lifecycleMutation.mutate('submit-review')}
              >
                Submit for Review
              </Button>
            ) : null}
            {ch.status === 'DRAFT' || ch.status === 'PAUSED' ? (
              <Button
                type="button"
                size="sm"
                loading={lifecycleMutation.isPending}
                onClick={() => lifecycleMutation.mutate('publish')}
              >
                Publish Live
              </Button>
            ) : null}
            {ch.status === 'REJECTED' ? (
              <Button
                type="button"
                size="sm"
                loading={lifecycleMutation.isPending}
                onClick={() => lifecycleMutation.mutate('reopen-draft')}
              >
                Reopen as Draft
              </Button>
            ) : null}
            {ch.status === 'PUBLISHED' ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => lifecycleMutation.mutate('pause')}
                >
                  Pause Applications
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setLifecycleConfirm({
                      action: 'close',
                      title: 'Close challenge to new applications?',
                      desc: 'Existing accepted teams and workspaces continue working normally.',
                    })
                  }
                >
                  Close Challenge
                </Button>
              </>
            ) : null}
          </div>
        ) : null}
      </header>

      {ch?.moderationNote ? (
        <InlineAlert
          tone={ch.status === 'REJECTED' ? 'danger' : 'warning'}
          title="Moderation Review Note"
          description={ch.moderationNote}
        />
      ) : null}

      <div className="grid gap-8 lg:grid-cols-12">
        <form
          className="lg:col-span-8 space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (totalWeight !== 100) {
              notify({
                title: 'Rubric weights must sum to 100%',
                description: `Current sum is ${totalWeight}%. Adjust criterion weights before saving.`,
                tone: 'danger',
              });
              return;
            }
            saveMutation.mutate(buildPayload());
          }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Problem Specification</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <FormField label="Challenge Title" htmlFor="ch-title" required>
                    <Input
                      id="ch-title"
                      required
                      minLength={5}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Offline-First Shelter Roster Protocol"
                    />
                  </FormField>
                </div>
                <FormField label="Category" htmlFor="ch-cat">
                  <SelectNative
                    id="ch-cat"
                    value={categorySlug}
                    onChange={(e) => setCategorySlug(e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </SelectNative>
                </FormField>
              </div>

              <FormField label="One-Paragraph Summary" htmlFor="ch-summary" required>
                <Textarea
                  id="ch-summary"
                  required
                  minLength={10}
                  className="min-h-[76px]"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Concise overview displayed in the challenge discovery grid..."
                />
              </FormField>

              <FormField label="Detailed Problem Statement" htmlFor="ch-problem" required>
                <Textarea
                  id="ch-problem"
                  required
                  minLength={20}
                  value={problemStatement}
                  onChange={(e) => setProblemStatement(e.target.value)}
                  placeholder="Describe the field failure modes, environment limits, and user workflow..."
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Desired Outcome" htmlFor="ch-outcome" required>
                  <Textarea
                    id="ch-outcome"
                    required
                    minLength={10}
                    value={desiredOutcome}
                    onChange={(e) => setDesiredOutcome(e.target.value)}
                    placeholder="What verified outcome solves this problem?"
                  />
                </FormField>
                <FormField label="Expected Deliverables" htmlFor="ch-deliv" required>
                  <Textarea
                    id="ch-deliv"
                    required
                    minLength={10}
                    value={expectedDeliverables}
                    onChange={(e) => setExpectedDeliverables(e.target.value)}
                    placeholder="Working prototype, benchmark report, test suite..."
                  />
                </FormField>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-3">
                <button
                  type="button"
                  onClick={() => setShowOptionalSettings((prev) => !prev)}
                  className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                >
                  {showOptionalSettings
                    ? 'Hide optional rules, grants & blind review settings'
                    : 'Optional: Add practical limits, grant stipend, or blind review settings'}
                </button>
              </div>
            </CardContent>
          </Card>

          {showOptionalSettings ? (
            <Card>
              <CardHeader>
                <CardTitle>Optional Rules &amp; Stipend Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  label="Constraints (optional)"
                  htmlFor="ch-constraints"
                  hint="Any limits teams should keep in mind (hardware, budget, offline use, privacy)."
                >
                  <Textarea
                    id="ch-constraints"
                    className="min-h-[70px]"
                    value={constraintsText}
                    onChange={(e) => setConstraintsText(e.target.value)}
                    placeholder="Hardware ceiling, battery life, regulatory or accessibility constraints..."
                  />
                </FormField>

                <div className="flex flex-wrap gap-6 pt-1 text-xs">
                  <label className="flex items-center gap-2 font-medium text-[var(--text-primary)] cursor-pointer">
                    <Checkbox
                      checked={blindEvaluation}
                      onChange={(e) => setBlindEvaluation(e.target.checked)}
                    />
                    <span>Hide team names while reviewers score (blind review)</span>
                  </label>
                  <label className="flex items-center gap-2 font-medium text-[var(--text-primary)] cursor-pointer">
                    <Checkbox
                      checked={allowResubmission}
                      onChange={(e) => setAllowResubmission(e.target.checked)}
                    />
                    <span>Allow teams to submit revised versions (v2+)</span>
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-3 border-t border-[var(--border-hairline)] pt-4">
                  <FormField label="Grant / Stipend Note (handled directly)" htmlFor="ch-rew-desc">
                    <Input
                      id="ch-rew-desc"
                      value={rewardDescription}
                      onChange={(e) => setRewardDescription(e.target.value)}
                      placeholder="Optional stipend or civic grant"
                    />
                  </FormField>
                  <FormField label="Currency" htmlFor="ch-rew-cur">
                    <Input
                      id="ch-rew-cur"
                      value={rewardCurrency}
                      onChange={(e) => setRewardCurrency(e.target.value)}
                      maxLength={8}
                    />
                  </FormField>
                  <FormField label="Amount (e.g. 2500)" htmlFor="ch-rew-amt">
                    <Input
                      id="ch-rew-amt"
                      type="number"
                      min={0}
                      value={rewardAmountMajor}
                      onChange={(e) => setRewardAmountMajor(e.target.value)}
                      placeholder="e.g. 2500"
                    />
                  </FormField>
                </div>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Who Can Join &amp; Helpful Skills</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="Difficulty" htmlFor="ch-diff">
                  <SelectNative
                    id="ch-diff"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                  >
                    <option value="BEGINNER">Beginner-Friendly</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                    <option value="EXPERT">Specialist</option>
                  </SelectNative>
                </FormField>
                <FormField label="Participation Mode" htmlFor="ch-mode">
                  <SelectNative
                    id="ch-mode"
                    value={participationMode}
                    onChange={(e) => {
                      const nextMode = e.target.value;
                      setParticipationMode(nextMode);
                      if (nextMode === 'SOLO') {
                        setMaxTeamSize(1);
                      }
                    }}
                  >
                    <option value="SOLO">Solo</option>
                    <option value="TEAM">Team</option>
                    <option value="EITHER">Solo or Team</option>
                  </SelectNative>
                </FormField>
                <FormField label="Max Team Size" htmlFor="ch-team-size">
                  <Input
                    id="ch-team-size"
                    type="number"
                    min={1}
                    max={20}
                    disabled={participationMode === 'SOLO'}
                    value={participationMode === 'SOLO' ? 1 : maxTeamSize}
                    onChange={(e) => setMaxTeamSize(e.target.value)}
                  />
                </FormField>
              </div>

              {skills.length > 0 ? (
                <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
                  <p className="text-xs font-medium text-[var(--text-primary)]">
                    Helpful Skills (optional — helps match the right builders)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((sk) => {
                      const active = selectedSkills.includes(sk.slug);
                      return (
                        <button
                          key={sk.slug}
                          type="button"
                          onClick={() =>
                            setSelectedSkills((prev) =>
                              active ? prev.filter((x) => x !== sk.slug) : [...prev, sk.slug]
                            )
                          }
                          className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {sk.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between space-y-0">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <div>
                  <CardTitle>How Solutions Will Be Scored (100% Total)</CardTitle>
                  <p className="text-xs text-[var(--text-muted)]">
                    Default weights already sum to 100%, or use the buttons to rebalance anytime.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {totalWeight !== 100 ? (
                  <Button type="button" size="xs" onClick={rebalanceTo100}>
                    Fix to 100%
                  </Button>
                ) : null}
                <Button type="button" variant="outline" size="xs" onClick={applyEvenSplit}>
                  Split Evenly
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() =>
                    setCriteria((prev) => [
                      ...prev,
                      {
                        name: 'Additional Goal',
                        description: '',
                        maxScore: 10,
                        weightPercent: 0,
                      },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Criterion
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {criteria.map((c, idx) => (
                <div
                  key={idx}
                  className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-3.5 sm:grid-cols-12 items-end"
                >
                  <div className="sm:col-span-5">
                    <FormField label="Criterion Name" htmlFor={`crit-name-${idx}`} required>
                      <Input
                        id={`crit-name-${idx}`}
                        required
                        value={c.name}
                        onChange={(e) => {
                          const next = [...criteria];
                          next[idx] = { ...c, name: e.target.value };
                          setCriteria(next);
                        }}
                      />
                    </FormField>
                  </div>
                  <div className="sm:col-span-3">
                    <FormField label="Weight %" htmlFor={`crit-weight-${idx}`} required>
                      <Input
                        id={`crit-weight-${idx}`}
                        type="number"
                        min={1}
                        max={100}
                        className="font-mono tnum"
                        value={c.weightPercent}
                        onChange={(e) => {
                          const next = [...criteria];
                          next[idx] = { ...c, weightPercent: Number(e.target.value) };
                          setCriteria(next);
                        }}
                      />
                    </FormField>
                  </div>
                  <div className="sm:col-span-3">
                    <FormField label="Max Points" htmlFor={`crit-max-${idx}`} required>
                      <Input
                        id={`crit-max-${idx}`}
                        type="number"
                        min={1}
                        max={100}
                        className="font-mono tnum"
                        value={c.maxScore}
                        onChange={(e) => {
                          const next = [...criteria];
                          next[idx] = { ...c, maxScore: Number(e.target.value) };
                          setCriteria(next);
                        }}
                      />
                    </FormField>
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    {criteria.length > 1 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove criterion ${c.name}`}
                        onClick={() => setCriteria((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}

              <div className="flex justify-end pt-2">
                <Button type="submit" size="lg" loading={saveMutation.isPending}>
                  {isEditing ? 'Save Challenge Changes' : 'Create Challenge Draft'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>

        {/* Publishing Readiness Checklist */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20 h-fit">
          <Card>
            <CardHeader>
              <CardTitle>Publishing Readiness</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">Rubric weight invariant</span>
                  <span
                    className={`font-mono font-semibold tnum ${
                      totalWeight === 100 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                    }`}
                  >
                    {totalWeight}% / 100%
                  </span>
                </div>
                <ProgressBar
                  value={Math.min(100, totalWeight)}
                  tone={totalWeight === 100 ? 'success' : 'warning'}
                  label="Rubric total weight"
                />
              </div>

              {ch ? (
                <div className="flex items-center justify-between text-xs border-t border-[var(--border-hairline)] pt-3">
                  <span className="text-[var(--text-muted)]">Lifecycle status</span>
                  <Badge variant={statusToBadgeVariant(ch.status)}>
                    {humanizeToken(ch.status)}
                  </Badge>
                </div>
              ) : null}

              <ul className="space-y-2 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-secondary)]">
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      title.trim().length >= 5
                        ? 'text-[var(--success)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>Concise title &amp; clear scope</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      problemStatement.trim().length >= 20
                        ? 'text-[var(--success)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>Problem statement &gt;= 20 chars</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      totalWeight === 100 ? 'text-[var(--success)]' : 'text-[var(--text-muted)]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>Rubric sums strictly to 100%</span>
                </li>
              </ul>

              {totalWeight !== 100 ? (
                <InlineAlert
                  tone="warning"
                  title="Rubric needs balancing"
                  description="All criteria weights must total exactly 100% before saving."
                />
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(lifecycleConfirm)}
        onOpenChange={(open) => {
          if (!open) setLifecycleConfirm(null);
        }}
        title={lifecycleConfirm?.title}
        description={lifecycleConfirm?.desc}
        confirmLabel="Confirm Status Change"
        variant="primary"
        loading={lifecycleMutation.isPending}
        onConfirm={() => {
          if (lifecycleConfirm) lifecycleMutation.mutate(lifecycleConfirm.action);
        }}
      />
    </div>
  );
}
