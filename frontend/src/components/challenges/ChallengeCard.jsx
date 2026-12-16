import { Link } from 'react-router-dom';
import { ArrowRight, Award, Calendar, CheckCircle2, Shield, Users } from 'lucide-react';
import { Badge, Card, ShowcaseBadge, statusToBadgeVariant } from '@/components/ui/primitives';
import { formatDate, formatMoneyMinor, humanizeToken } from '@/lib/formatters';

export function ChallengeCard({ challenge }) {
  const org = challenge.publisher;
  const hasOrg = Boolean(org?.organizationSlug && org?.organizationName);
  const grantText =
    challenge.rewardAmountMinor != null
      ? `${formatMoneyMinor(challenge.rewardAmountMinor, challenge.rewardCurrency)} off-platform`
      : challenge.rewardDescription
        ? 'Off-platform award'
        : null;

  const visibleSkills = challenge.requiredSkills?.slice(0, 2) || [];
  const extraSkillCount = Math.max(0, (challenge.requiredSkills?.length || 0) - 2);

  return (
    <Card variant="interactive" className="group flex h-full min-w-0 flex-col justify-between p-5">
      <div className="space-y-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 min-h-[22px]">
            <Badge variant={statusToBadgeVariant(challenge.status)}>
              {humanizeToken(challenge.status)}
            </Badge>
            {challenge.showcase ? <ShowcaseBadge kind="challenge" /> : null}
            {grantText ? (
              <Badge variant="accent" title="Off-platform sponsor award or grant">
                <Award className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{grantText}</span>
              </Badge>
            ) : null}
          </div>
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)] truncate">
            {challenge.categoryName}
          </p>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-[16px] font-semibold leading-snug tracking-tight text-[var(--text-primary)] line-clamp-2">
            <Link
              to={`/challenges/${challenge.slug}`}
              className="hover:text-[var(--accent)] transition-colors focus-visible:outline-none focus-visible:underline"
            >
              {challenge.title}
            </Link>
          </h3>

          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
            {hasOrg ? (
              <>
                <Link
                  to={`/organizations/${org.organizationSlug}`}
                  className="font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline"
                >
                  {org.organizationName}
                </Link>
                {org.verificationStatus === 'VERIFIED' && !org.showcase && !challenge.showcase ? (
                  <span
                    className="inline-flex items-center gap-0.5 text-[var(--success)] font-medium"
                    title="Verified organization"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="sr-only">Verified</span>
                  </span>
                ) : null}
              </>
            ) : (
              <span className="font-medium text-[var(--text-secondary)]">
                {org?.creatorDisplayName || 'Independent Publisher'}
              </span>
            )}
            {challenge.blindEvaluation ? (
              <span
                className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--text-muted)]"
                title="Blind rubric evaluation enabled"
              >
                <Shield className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Blind review</span>
              </span>
            ) : null}
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-2">
          {challenge.summary}
        </p>

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <Badge variant="outline">{humanizeToken(challenge.difficulty)}</Badge>
          <Badge variant="outline">{humanizeToken(challenge.participationMode)}</Badge>
          {visibleSkills.map((sk) => (
            <Badge key={sk.slug} variant="neutral">
              {sk.name}
            </Badge>
          ))}
          {extraSkillCount > 0 ? (
            <Badge variant="neutral" className="tnum">
              +{extraSkillCount}
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-muted)]">
        <div className="flex items-center gap-3 tnum">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Up to {challenge.maxTeamSize || 1}</span>
          </span>
          {challenge.dueAt ? (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Due {formatDate(challenge.dueAt)}</span>
            </span>
          ) : null}
        </div>
        <Link
          to={`/challenges/${challenge.slug}`}
          aria-label={`View ${challenge.title}`}
          className="inline-flex items-center gap-1 font-medium text-[var(--accent)] group-hover:gap-1.5 transition-[gap,color] duration-150"
        >
          <span>View</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
