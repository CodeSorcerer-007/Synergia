import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, CheckCircle2, Users } from 'lucide-react';
import { Card, CardContent, Badge, statusToBadgeVariant } from '@/components/ui/primitives';
import { formatDate, formatMinorMoney } from '@/lib/utils';

export function ChallengeCard({ challenge }) {
  const publisher = challenge.publisher || {};
  const reward = formatMinorMoney(challenge.rewardAmountMinor, challenge.rewardCurrency);

  return (
    <Card className="flex flex-col justify-between transition-colors hover:border-[var(--border-strong)]">
      <CardContent className="flex h-full flex-col justify-between pt-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant={statusToBadgeVariant(challenge.status)}>
              {challenge.status?.replaceAll('_', ' ')}
            </Badge>
            <span className="text-xs font-medium text-[var(--text-muted)]">
              {challenge.categoryName}
            </span>
          </div>

          <h3 className="mt-3 text-base font-semibold leading-snug text-[var(--text)]">
            <Link
              to={`/challenges/${challenge.slug}`}
              className="hover:text-[var(--accent)] focus-visible:outline-none focus-visible:underline"
            >
              {challenge.title}
            </Link>
          </h3>

          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            {publisher.organizationSlug ? (
              <Link
                to={`/organizations/${publisher.organizationSlug}`}
                className="font-medium text-[var(--text)] hover:underline"
              >
                {publisher.organizationName || publisher.creatorDisplayName || 'Organization'}
              </Link>
            ) : (
              <span className="font-medium text-[var(--text)]">
                {publisher.organizationName ||
                  publisher.creatorDisplayName ||
                  'Independent Publisher'}
              </span>
            )}
            {publisher.verificationStatus === 'VERIFIED' && (
              <span
                className="inline-flex items-center gap-0.5 text-[var(--success)]"
                title="Verified organization"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sr-only">Verified</span>
              </span>
            )}
          </div>

          <p className="mt-2.5 line-clamp-3 text-sm text-[var(--text-muted)]">
            {challenge.summary}
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            <Badge variant="outline">{challenge.difficulty}</Badge>
            <Badge variant="outline">{challenge.participationMode}</Badge>
            {challenge.requiredSkills?.slice(0, 3).map((s) => (
              <Badge key={s.slug} variant="default">
                {s.name}
              </Badge>
            ))}
          </div>
        </div>

        <div className="mt-5 border-t border-[var(--border)] pt-3.5 flex items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Up to {challenge.maxTeamSize || 1}
            </span>
            {challenge.dueAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Due {formatDate(challenge.dueAt)}
              </span>
            )}
            {reward && (
              <span className="font-medium text-[var(--text)]" title="Off-platform metadata">
                {reward} (off-platform)
              </span>
            )}
          </div>

          <Link
            to={`/challenges/${challenge.slug}`}
            className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline shrink-0"
          >
            View <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
