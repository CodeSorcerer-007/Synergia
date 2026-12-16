import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Eye } from 'lucide-react';
import { api } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { FormField, Input, SelectNative, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import { ConfirmDialog } from '@/components/ui/overlay';
import { ErrorState, InlineAlert, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { humanizeToken } from '@/lib/formatters';
import {
  OptionalSettingsCard,
  ReadinessSidebar,
  RubricCriteriaCard,
} from '@/pages/challenge-editor/ChallengeEditorSections';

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
  const [rewardCurrency, setRewardCurrency] = useState('INR');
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
      setRewardCurrency(ch.rewardCurrency || 'INR');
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
      notify({ title: message, tone: 'success' });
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

  if (orgQuery.isError || (isEditing && existingQuery.isError)) {
    return (
      <div className="synergia-container py-10">
        <ErrorState
          title="Could not load challenge editor"
          message={orgQuery.error?.message || existingQuery.error?.message}
          onRetry={() => {
            orgQuery.refetch();
            if (isEditing) existingQuery.refetch();
          }}
        />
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
                onClick={() =>
                  setLifecycleConfirm({
                    action: 'publish',
                    title: 'Publish challenge live?',
                    desc: 'Verified organizations publish immediately to the public directory; unverified organizations are routed to moderation review.',
                  })
                }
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
                  loading={lifecycleMutation.isPending}
                  onClick={() =>
                    setLifecycleConfirm({
                      action: 'pause',
                      title: 'Pause incoming applications?',
                      desc: 'Builders will not be able to submit new applications until you publish the challenge again.',
                    })
                  }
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
                      placeholder="Monsoon Relief Shelter Roster"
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
                  aria-expanded={showOptionalSettings}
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
            <OptionalSettingsCard
              constraintsText={constraintsText}
              onConstraintsChange={setConstraintsText}
              blindEvaluation={blindEvaluation}
              onBlindEvaluationChange={setBlindEvaluation}
              allowResubmission={allowResubmission}
              onAllowResubmissionChange={setAllowResubmission}
              rewardDescription={rewardDescription}
              onRewardDescriptionChange={setRewardDescription}
              rewardCurrency={rewardCurrency}
              onRewardCurrencyChange={setRewardCurrency}
              rewardAmountMajor={rewardAmountMajor}
              onRewardAmountChange={setRewardAmountMajor}
            />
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
                    Helpful Skills (optional, helps match the right builders)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((sk) => {
                      const active = selectedSkills.includes(sk.slug);
                      return (
                        <button
                          key={sk.slug}
                          type="button"
                          aria-pressed={active}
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

          <RubricCriteriaCard
            criteria={criteria}
            totalWeight={totalWeight}
            onChangeCriteria={setCriteria}
            onRebalance={rebalanceTo100}
            onEvenSplit={applyEvenSplit}
            isEditing={isEditing}
            isSaving={saveMutation.isPending}
          />
        </form>

        <ReadinessSidebar
          challenge={ch}
          title={title}
          problemStatement={problemStatement}
          totalWeight={totalWeight}
        />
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
