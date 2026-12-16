import { CheckCircle2, Plus, Scale, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox, FormField, Input, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ProgressBar,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import { InlineAlert } from '@/components/feedback/Feedback';
import { humanizeToken } from '@/lib/formatters';

export function OptionalSettingsCard({
  constraintsText,
  onConstraintsChange,
  blindEvaluation,
  onBlindEvaluationChange,
  allowResubmission,
  onAllowResubmissionChange,
  rewardDescription,
  onRewardDescriptionChange,
  rewardCurrency,
  onRewardCurrencyChange,
  rewardAmountMajor,
  onRewardAmountChange,
}) {
  return (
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
            onChange={(e) => onConstraintsChange(e.target.value)}
            placeholder="Hardware ceiling, battery life, regulatory or accessibility constraints..."
          />
        </FormField>

        <div className="flex flex-wrap gap-6 pt-1 text-xs">
          <label className="flex items-center gap-2 font-medium text-[var(--text-primary)] cursor-pointer">
            <Checkbox
              checked={blindEvaluation}
              onChange={(e) => onBlindEvaluationChange(e.target.checked)}
            />
            <span>Hide team names while reviewers score (blind review)</span>
          </label>
          <label className="flex items-center gap-2 font-medium text-[var(--text-primary)] cursor-pointer">
            <Checkbox
              checked={allowResubmission}
              onChange={(e) => onAllowResubmissionChange(e.target.checked)}
            />
            <span>Allow teams to submit revised versions (v2+)</span>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3 border-t border-[var(--border-hairline)] pt-4">
          <FormField label="Grant / Stipend Note (handled directly)" htmlFor="ch-rew-desc">
            <Input
              id="ch-rew-desc"
              value={rewardDescription}
              onChange={(e) => onRewardDescriptionChange(e.target.value)}
              placeholder="Optional stipend or civic grant"
            />
          </FormField>
          <FormField label="Currency" htmlFor="ch-rew-cur">
            <Input
              id="ch-rew-cur"
              value={rewardCurrency}
              onChange={(e) => onRewardCurrencyChange(e.target.value)}
              maxLength={8}
            />
          </FormField>
          <FormField label="Amount (e.g. 150000)" htmlFor="ch-rew-amt">
            <Input
              id="ch-rew-amt"
              type="number"
              min={0}
              value={rewardAmountMajor}
              onChange={(e) => onRewardAmountChange(e.target.value)}
              placeholder="e.g. 150000"
            />
          </FormField>
        </div>
      </CardContent>
    </Card>
  );
}

export function RubricCriteriaCard({
  criteria,
  totalWeight,
  onChangeCriteria,
  onRebalance,
  onEvenSplit,
  isEditing,
  isSaving,
}) {
  return (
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
            <Button type="button" size="xs" onClick={onRebalance}>
              Fix to 100%
            </Button>
          ) : null}
          <Button type="button" variant="outline" size="xs" onClick={onEvenSplit}>
            Split Evenly
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() =>
              onChangeCriteria((prev) => [
                ...prev,
                { name: 'Additional Goal', description: '', maxScore: 10, weightPercent: 0 },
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
                    onChangeCriteria(next);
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
                    onChangeCriteria(next);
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
                    onChangeCriteria(next);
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
                  onClick={() => onChangeCriteria((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" aria-hidden="true" />
                </Button>
              ) : null}
            </div>
            <div className="sm:col-span-12">
              <FormField label="Scoring Guidance (optional)" htmlFor={`crit-desc-${idx}`}>
                <Input
                  id={`crit-desc-${idx}`}
                  value={c.description || ''}
                  placeholder="Describe what distinguishes a strong score on this criterion..."
                  onChange={(e) => {
                    const next = [...criteria];
                    next[idx] = { ...c, description: e.target.value };
                    onChangeCriteria(next);
                  }}
                />
              </FormField>
            </div>
          </div>
        ))}

        <div className="flex justify-end pt-2">
          <Button type="submit" size="lg" loading={isSaving}>
            {isEditing ? 'Save Challenge Changes' : 'Create Challenge Draft'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function ReadinessSidebar({ challenge, title, problemStatement, totalWeight }) {
  return (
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

          {challenge ? (
            <div className="flex items-center justify-between text-xs border-t border-[var(--border-hairline)] pt-3">
              <span className="text-[var(--text-muted)]">Lifecycle status</span>
              <Badge variant={statusToBadgeVariant(challenge.status)}>
                {humanizeToken(challenge.status)}
              </Badge>
            </div>
          ) : null}

          <ul className="space-y-2 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-secondary)]">
            <li className="flex items-center gap-2">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  title.trim().length >= 5 ? 'text-[var(--success)]' : 'text-[var(--text-muted)]'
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
  );
}
