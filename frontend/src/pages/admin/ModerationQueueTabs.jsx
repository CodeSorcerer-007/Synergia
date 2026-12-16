import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge, Card, ShowcaseBadge, statusToBadgeVariant } from '@/components/ui/primitives';
import { EmptyState } from '@/components/feedback/Feedback';
import { humanizeToken } from '@/lib/formatters';

export function PendingChallengesTab({
  pendingChallenges,
  isSubmitting,
  onApprove,
  onRequestReject,
}) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-[var(--text-primary)]">
        Pending Review Challenges
      </h2>
      {pendingChallenges.length === 0 ? (
        <EmptyState
          title="Review queue is clear"
          description="Unverified organizations submitting first challenges appear here for approval."
        />
      ) : (
        <div className="space-y-3">
          {pendingChallenges.map((ch) => (
            <Card
              key={ch.id}
              className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={statusToBadgeVariant(ch.status)}>
                    {humanizeToken(ch.status)}
                  </Badge>
                  {ch.showcase ? <ShowcaseBadge kind="challenge" /> : null}
                  <span className="text-xs text-[var(--text-muted)]">
                    {ch.publisher?.organizationName || ch.publisher?.creatorDisplayName}
                  </span>
                </div>
                <Link
                  to={`/challenges/${ch.slug}`}
                  className="block text-base font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                >
                  {ch.title}
                </Link>
                <p className="text-xs text-[var(--text-secondary)]">{ch.summary}</p>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  loading={isSubmitting}
                  onClick={() => onApprove(ch.id)}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Approve
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  onClick={() => onRequestReject(ch)}
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Reject
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function ModerationReportsTab({ reports, reportFilter, onFilterChange, onOpenResolve }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Safety &amp; Policy Reports
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {['', 'OPEN', 'APPEALED', 'ESCALATED', 'RESOLVED'].map((st) => (
            <button
              key={st || 'ALL'}
              type="button"
              aria-pressed={reportFilter === st}
              onClick={() => onFilterChange(st)}
              className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                reportFilter === st
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {st ? humanizeToken(st) : 'All'}
            </button>
          ))}
        </div>
      </div>

      {reports.length === 0 ? (
        <EmptyState
          title="No matching moderation reports"
          description="Reports filed by users or appealed by content owners appear here."
        />
      ) : (
        <div className="space-y-3">
          {reports.map((rep) => (
            <Card key={rep.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={statusToBadgeVariant(rep.status)}>
                      {humanizeToken(rep.status)}
                    </Badge>
                    <Badge variant="outline">{humanizeToken(rep.targetType)}</Badge>
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {rep.targetId}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">
                    {rep.reason}
                  </h3>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onOpenResolve(rep)}
                >
                  Resolve / Update
                </Button>
              </div>

              {rep.details ? (
                <p className="text-sm text-[var(--text-secondary)]">{rep.details}</p>
              ) : null}

              {rep.appealNote ? (
                <div className="rounded-[var(--radius-sm)] border border-[var(--warning-border)] bg-[var(--warning-soft)] p-3 text-xs">
                  <strong className="text-[var(--text-primary)]">Owner Appeal Note: </strong>
                  <span className="text-[var(--text-secondary)]">{rep.appealNote}</span>
                </div>
              ) : null}

              {rep.resolutionNotes ? (
                <p className="text-xs text-[var(--text-muted)]">
                  Resolution ({humanizeToken(rep.resolutionAction)}): {rep.resolutionNotes}
                </p>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
