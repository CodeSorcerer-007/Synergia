import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api/client';
import { challengeSchema } from '@/lib/validation/schemas';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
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
import { InlineAlert, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { PLATFORM_DEFAULTS } from '@/models/types';

export function ChallengeEditorPage() {
  const { slug, challengeId } = useParams();
  const isEditing = Boolean(challengeId);
  const { toast } = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [criteria, setCriteria] = useState([
    {
      name: 'Problem Fit & Usability',
      description: 'Addresses core operational constraints.',
      maxScore: 10,
      weightPercent: 40,
    },
    {
      name: 'Technical Reliability & Security',
      description: 'Tests, safe error handling, clean code.',
      maxScore: 10,
      weightPercent: 35,
    },
    {
      name: 'Documentation & Evidence',
      description: 'Clear setup guide and validation results.',
      maxScore: 10,
      weightPercent: 25,
    },
  ]);
  const [selectedSkillSlugs, setSelectedSkillSlugs] = useState([]);
  const [skillToAdd, setSkillToAdd] = useState('');
  const [tagsText, setTagsText] = useState('');

  const orgQuery = useQuery({
    queryKey: ['organizations', 'slug', slug],
    queryFn: () => api.get(`/organizations/${slug}`),
  });

  const categoriesQuery = useQuery({
    queryKey: ['taxonomy', 'categories'],
    queryFn: () => api.get('/taxonomy/categories', { skipAuthRefresh: true }),
    staleTime: 10 * 60_000,
  });

  const skillsQuery = useQuery({
    queryKey: ['taxonomy', 'skills'],
    queryFn: () => api.get('/taxonomy/skills', { skipAuthRefresh: true }),
    staleTime: 10 * 60_000,
  });

  const existingQuery = useQuery({
    queryKey: ['challenges', 'id', challengeId],
    queryFn: () => api.get(`/challenges/${challengeId}`),
    enabled: isEditing,
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(challengeSchema),
    defaultValues: {
      organizationId: '',
      categorySlug: 'software-systems',
      title: '',
      summary: '',
      problemStatement: '',
      backgroundContext: '',
      desiredOutcome: '',
      constraintsText: '',
      expectedDeliverables: '',
      eligibilityRequirements: 'Open to builders meeting required skill areas.',
      difficulty: 'INTERMEDIATE',
      participationMode: 'TEAM',
      visibility: 'PUBLIC',
      blindEvaluation: false,
      allowResubmission: true,
      maxTeamSize: 4,
      maxParticipants: 30,
      rewardDescription: '',
      rewardCurrency: 'USD',
      rewardAmount: '',
      dueAt: '',
    },
  });

  useEffect(() => {
    if (orgQuery.data?.id && !isEditing) {
      setValue('organizationId', orgQuery.data.id);
    }
  }, [orgQuery.data, isEditing, setValue]);

  useEffect(() => {
    const ch = existingQuery.data;
    if (!ch) return;
    reset({
      organizationId: ch.publisher?.organizationId || orgQuery.data?.id || '',
      categorySlug: ch.categorySlug || 'software-systems',
      title: ch.title || '',
      summary: ch.summary || '',
      problemStatement: ch.problemStatement || '',
      backgroundContext: ch.backgroundContext || '',
      desiredOutcome: ch.desiredOutcome || '',
      constraintsText: ch.constraintsText || '',
      expectedDeliverables: ch.expectedDeliverables || '',
      eligibilityRequirements: ch.eligibilityRequirements || '',
      difficulty: ch.difficulty || 'INTERMEDIATE',
      participationMode: ch.participationMode || 'TEAM',
      visibility: ch.visibility || 'PUBLIC',
      blindEvaluation: Boolean(ch.blindEvaluation),
      allowResubmission: Boolean(ch.allowResubmission),
      maxTeamSize: ch.maxTeamSize ?? 4,
      maxParticipants: ch.maxParticipants ?? 30,
      rewardDescription: ch.rewardDescription || '',
      rewardCurrency: ch.rewardCurrency || 'USD',
      rewardAmount: ch.rewardAmountMinor ? String(Math.round(ch.rewardAmountMinor / 100)) : '',
      dueAt: ch.dueAt ? ch.dueAt.slice(0, 10) : '',
    });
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
    setSelectedSkillSlugs(
      (ch.requiredSkills || []).map((s) => ({
        skillSlug: s.slug,
        name: s.name,
        importance: s.importance,
      }))
    );
    setTagsText((ch.tags || []).join(', '));
  }, [existingQuery.data, orgQuery.data?.id, reset]);

  const totalWeight = criteria.reduce((sum, c) => sum + Number(c.weightPercent || 0), 0);

  const lifecycleMutation = useMutation({
    mutationFn: ({ action, submitForReviewOnly = false }) =>
      api.post(`/challenges/${challengeId}/${action}`, {
        reason: `Updated via org console`,
        submitForReviewOnly,
      }),
    onSuccess: (res) => {
      toast({ title: `Challenge status: ${res.status}`, variant: 'success' });
      qc.invalidateQueries({ queryKey: ['challenges'] });
      qc.invalidateQueries({ queryKey: ['organizations'] });
    },
    onError: (err) =>
      toast({ title: 'Lifecycle update failed', description: err.message, variant: 'danger' }),
  });

  const onSubmit = async (values) => {
    if (totalWeight !== 100) {
      toast({
        title: 'Rubric must total 100%',
        description: `Current total is ${totalWeight}%.`,
        variant: 'danger',
      });
      return;
    }

    const amountNum = values.rewardAmount?.trim()
      ? Math.round(Number(values.rewardAmount) * 100)
      : null;
    const payload = {
      organizationId: values.organizationId,
      categorySlug: values.categorySlug,
      title: values.title,
      summary: values.summary,
      problemStatement: values.problemStatement,
      backgroundContext: values.backgroundContext || null,
      desiredOutcome: values.desiredOutcome,
      constraintsText: values.constraintsText || null,
      expectedDeliverables: values.expectedDeliverables,
      eligibilityRequirements: values.eligibilityRequirements || null,
      difficulty: values.difficulty,
      participationMode: values.participationMode,
      visibility: values.visibility,
      blindEvaluation: values.blindEvaluation,
      allowResubmission: values.allowResubmission,
      maxTeamSize: Number(values.maxTeamSize),
      maxParticipants: Number(values.maxParticipants),
      rewardDescription: values.rewardDescription || null,
      rewardCurrency: values.rewardDescription || amountNum ? values.rewardCurrency || 'USD' : null,
      rewardAmountMinor: Number.isFinite(amountNum) ? amountNum : null,
      rewardTerms:
        values.rewardDescription || amountNum ? PLATFORM_DEFAULTS.paymentDisclaimer : null,
      dueAt: values.dueAt ? new Date(`${values.dueAt}T23:59:59Z`).toISOString() : null,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      requiredSkills: selectedSkillSlugs.map(({ skillSlug, importance }) => ({
        skillSlug,
        importance,
      })),
      evaluationCriteria: criteria.map((c) => ({
        name: c.name,
        description: c.description || '',
        maxScore: Number(c.maxScore),
        weightPercent: Number(c.weightPercent),
      })),
    };

    try {
      const saved = isEditing
        ? await api.patch(`/challenges/${challengeId}`, payload)
        : await api.post('/challenges', payload);
      toast({
        title: isEditing ? 'Challenge updated' : 'Challenge draft created',
        variant: 'success',
      });
      qc.invalidateQueries({ queryKey: ['organizations'] });
      qc.invalidateQueries({ queryKey: ['challenges'] });
      if (!isEditing) {
        navigate(`/org/${slug}/challenges/${saved.id}/edit`, { replace: true });
      }
    } catch (err) {
      toast({ title: 'Save failed', description: err.message, variant: 'danger' });
    }
  };

  if (orgQuery.isLoading || (isEditing && existingQuery.isLoading)) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <PageSkeleton cards={3} />
      </div>
    );
  }

  const ch = existingQuery.data;
  const categories = categoriesQuery.data ?? [];
  const skills = skillsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={`/org/${slug}`}
            className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Organization Console
          </Link>
          <div className="mt-2 flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
              {isEditing ? 'Edit Challenge' : 'Create Challenge Draft'}
            </h1>
            {ch?.status && <Badge variant={statusToBadgeVariant(ch.status)}>{ch.status}</Badge>}
          </div>
        </div>

        {isEditing && ch && (
          <div className="flex flex-wrap gap-2">
            {(ch.status === 'DRAFT' ||
              ch.status === 'PAUSED' ||
              ch.status === 'PENDING_REVIEW') && (
              <Button size="sm" onClick={() => lifecycleMutation.mutate({ action: 'publish' })}>
                Publish Live
              </Button>
            )}
            {ch.status === 'DRAFT' && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  lifecycleMutation.mutate({ action: 'publish', submitForReviewOnly: true })
                }
              >
                Submit for Mod Review
              </Button>
            )}
            {ch.status === 'PUBLISHED' && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => lifecycleMutation.mutate({ action: 'pause' })}
                >
                  Pause
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => lifecycleMutation.mutate({ action: 'close' })}
                >
                  Close
                </Button>
              </>
            )}
            {ch.status === 'REJECTED' && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => lifecycleMutation.mutate({ action: 'reopen-draft' })}
              >
                Reopen Draft
              </Button>
            )}
            {ch.status === 'CLOSED' && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => lifecycleMutation.mutate({ action: 'archive' })}
              >
                Archive
              </Button>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Core Problem Brief</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Label htmlFor="ch-title">Challenge Title *</Label>
                <Input
                  id="ch-title"
                  className="mt-1"
                  error={errors.title?.message}
                  {...register('title')}
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-[var(--danger)]">{errors.title.message}</p>
                )}
              </div>
              <div>
                <Label>Category *</Label>
                <Select
                  value={watch('categorySlug')}
                  onValueChange={(v) => setValue('categorySlug', v)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.slug} value={c.slug}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="ch-summary">One-Paragraph Summary *</Label>
              <Textarea id="ch-summary" rows={2} className="mt-1" {...register('summary')} />
              {errors.summary && (
                <p className="mt-1 text-xs text-[var(--danger)]">{errors.summary.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="ch-problem">Detailed Problem Statement *</Label>
              <Textarea
                id="ch-problem"
                rows={4}
                className="mt-1"
                {...register('problemStatement')}
              />
              {errors.problemStatement && (
                <p className="mt-1 text-xs text-[var(--danger)]">
                  {errors.problemStatement.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ch-outcome">Desired Outcome *</Label>
                <Textarea
                  id="ch-outcome"
                  rows={3}
                  className="mt-1"
                  {...register('desiredOutcome')}
                />
                {errors.desiredOutcome && (
                  <p className="mt-1 text-xs text-[var(--danger)]">
                    {errors.desiredOutcome.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="ch-deliv">Expected Deliverables *</Label>
                <Textarea
                  id="ch-deliv"
                  rows={3}
                  className="mt-1"
                  {...register('expectedDeliverables')}
                />
                {errors.expectedDeliverables && (
                  <p className="mt-1 text-xs text-[var(--danger)]">
                    {errors.expectedDeliverables.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ch-constraints">Technical &amp; Operational Constraints</Label>
                <Textarea
                  id="ch-constraints"
                  rows={2}
                  className="mt-1"
                  {...register('constraintsText')}
                />
              </div>
              <div>
                <Label htmlFor="ch-elig">Eligibility Notes</Label>
                <Textarea
                  id="ch-elig"
                  rows={2}
                  className="mt-1"
                  {...register('eligibilityRequirements')}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Parameters &amp; Informational Grant Metadata</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <Label>Difficulty</Label>
                <Select
                  value={watch('difficulty')}
                  onValueChange={(v) => setValue('difficulty', v)}
                >
                  <SelectTrigger className="mt-1">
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
              <div>
                <Label>Participation</Label>
                <Select
                  value={watch('participationMode')}
                  onValueChange={(v) => setValue('participationMode', v)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SOLO">Solo</SelectItem>
                    <SelectItem value="TEAM">Team</SelectItem>
                    <SelectItem value="EITHER">Either</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="ch-team-size">Max Team Size</Label>
                <Input
                  id="ch-team-size"
                  type="number"
                  className="mt-1"
                  {...register('maxTeamSize')}
                />
              </div>
              <div>
                <Label htmlFor="ch-due">Due Date</Label>
                <Input id="ch-due" type="date" className="mt-1" {...register('dueAt')} />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 text-xs text-[var(--text-muted)]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="accent-[var(--accent)]"
                  {...register('blindEvaluation')}
                />
                <span>Enable Blind Evaluation (mask contributor identities while evaluating)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="accent-[var(--accent)]"
                  {...register('allowResubmission')}
                />
                <span>Allow versioned resubmissions</span>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 border-t border-[var(--border)] pt-4">
              <div>
                <Label htmlFor="ch-rdesc">Grant / Prize Description (optional)</Label>
                <Input
                  id="ch-rdesc"
                  className="mt-1"
                  placeholder="e.g. Micro-grant for field pilot"
                  {...register('rewardDescription')}
                />
              </div>
              <div>
                <Label htmlFor="ch-rcurr">Currency</Label>
                <Input
                  id="ch-rcurr"
                  className="mt-1"
                  placeholder="USD"
                  {...register('rewardCurrency')}
                />
              </div>
              <div>
                <Label htmlFor="ch-ramt">Amount (major units)</Label>
                <Input
                  id="ch-ramt"
                  className="mt-1"
                  placeholder="2500"
                  {...register('rewardAmount')}
                />
              </div>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {PLATFORM_DEFAULTS.paymentDisclaimer}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Skills &amp; Tags</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <div className="min-w-[200px] flex-1">
                <Select value={skillToAdd} onValueChange={setSkillToAdd}>
                  <SelectTrigger>
                    <SelectValue placeholder="Add required skill…" />
                  </SelectTrigger>
                  <SelectContent>
                    {skills.map((s) => (
                      <SelectItem key={s.slug} value={s.slug}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const found = skills.find((s) => s.slug === skillToAdd);
                  if (found && !selectedSkillSlugs.some((x) => x.skillSlug === found.slug)) {
                    setSelectedSkillSlugs((prev) => [
                      ...prev,
                      { skillSlug: found.slug, name: found.name, importance: 'REQUIRED' },
                    ]);
                  }
                  setSkillToAdd('');
                }}
              >
                <Plus className="h-4 w-4" /> Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedSkillSlugs.map((s) => (
                <Badge key={s.skillSlug} variant="accent" className="gap-1.5">
                  {s.name || s.skillSlug}
                  <button
                    type="button"
                    aria-label={`Remove ${s.name || s.skillSlug}`}
                    onClick={() =>
                      setSelectedSkillSlugs((prev) =>
                        prev.filter((x) => x.skillSlug !== s.skillSlug)
                      )
                    }
                  >
                    ×
                  </button>
                </Badge>
              ))}
            </div>
            <div>
              <Label htmlFor="ch-tags">Tags (comma separated)</Label>
              <Input
                id="ch-tags"
                className="mt-1"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="civic-tech, offline-first"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Evaluation Rubric Criteria</CardTitle>
            <Badge variant={totalWeight === 100 ? 'success' : 'danger'}>
              Weight Total: {totalWeight}% / 100%
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {totalWeight !== 100 && (
              <InlineAlert
                tone="danger"
                title="Rubric weights must equal 100%"
                description="Adjust criterion weights before saving."
              />
            )}
            {criteria.map((c, idx) => (
              <div
                key={idx}
                className="grid gap-2 sm:grid-cols-12 items-end rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3"
              >
                <div className="sm:col-span-4">
                  <Label>Criterion Name</Label>
                  <Input
                    className="mt-1"
                    value={c.name}
                    onChange={(e) =>
                      setCriteria((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                      )
                    }
                  />
                </div>
                <div className="sm:col-span-4">
                  <Label>Description</Label>
                  <Input
                    className="mt-1"
                    value={c.description}
                    onChange={(e) =>
                      setCriteria((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x))
                      )
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label>Weight %</Label>
                  <Input
                    type="number"
                    className="mt-1"
                    value={c.weightPercent}
                    onChange={(e) =>
                      setCriteria((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, weightPercent: Number(e.target.value) } : x
                        )
                      )
                    }
                  />
                </div>
                <div className="sm:col-span-1">
                  <Label>Max</Label>
                  <Input
                    type="number"
                    className="mt-1"
                    value={c.maxScore}
                    onChange={(e) =>
                      setCriteria((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, maxScore: Number(e.target.value) } : x
                        )
                      )
                    }
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  {criteria.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setCriteria((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setCriteria((prev) => [
                  ...prev,
                  { name: 'Impact Potential', description: '', maxScore: 10, weightPercent: 0 },
                ])
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Criterion
            </Button>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button variant="outline" type="button" onClick={() => navigate(`/org/${slug}`)}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting || totalWeight !== 100}>
            {isSubmitting
              ? 'Saving…'
              : isEditing
                ? 'Save Challenge Updates'
                : 'Create Challenge Draft'}
          </Button>
        </div>
      </form>
    </div>
  );
}
