import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium border transition-colors',
  {
    variants: {
      variant: {
        neutral:
          'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
        default:
          'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
        outline: 'bg-transparent text-[var(--text-secondary)] border-[var(--border-strong)]',
        accent: 'bg-[var(--accent-soft)] text-[var(--accent)] border-transparent',
        success: 'bg-[var(--success-soft)] text-[var(--success)] border-transparent',
        warning: 'bg-[var(--warning-soft)] text-[var(--warning)] border-transparent',
        danger: 'bg-[var(--danger-soft)] text-[var(--danger)] border-transparent',
        info: 'bg-[var(--info-soft)] text-[var(--info)] border-transparent',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

/**
 * Maps domain verification, challenge, application, or task statuses to semantic badge tones.
 * @param {string | null | undefined} status
 * @returns {'neutral'|'accent'|'success'|'warning'|'danger'|'info'}
 */
export function statusToBadgeVariant(status) {
  switch (status) {
    case 'PUBLISHED':
    case 'ACCEPTED':
    case 'FINALIZED':
    case 'DONE':
    case 'COMPLETED':
    case 'VERIFIED':
    case 'PUBLISHER_CONFIRMED':
    case 'PLATFORM_VERIFIED':
    case 'AVAILABLE':
    case 'ACTIVE':
    case 'RESOLVED':
      return 'success';
    case 'PENDING_REVIEW':
    case 'UNDER_REVIEW':
    case 'UNDER_EVALUATION':
    case 'SHORTLISTED':
    case 'REVISION_REQUESTED':
    case 'NEEDS_REVISION':
    case 'IN_REVIEW':
    case 'PAUSED':
    case 'LIMITED':
    case 'PEER_CONFIRMED':
    case 'EVIDENCE_ATTACHED':
    case 'OPEN':
      return 'warning';
    case 'REJECTED':
    case 'NOT_ACCEPTED':
    case 'BLOCKED':
    case 'DISPUTED':
    case 'RESTRICTED':
    case 'ESCALATED':
    case 'UNAVAILABLE':
      return 'danger';
    case 'IN_PROGRESS':
    case 'SUBMITTED':
    case 'RESUBMITTED':
    case 'ACCEPTED_WITH_CONDITIONS':
      return 'info';
    default:
      return 'neutral';
  }
}

export function Card({ className, ...props }) {
  return (
    <div
      className={cn(
        'rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]',
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }) {
  return <div className={cn('flex flex-col gap-1 p-5 pb-3', className)} {...props} />;
}

export function CardTitle({ className, ...props }) {
  return (
    <h3
      className={cn('text-base font-semibold tracking-tight text-[var(--text-primary)]', className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }) {
  return <p className={cn('text-sm text-[var(--text-secondary)]', className)} {...props} />;
}

export function CardContent({ className, ...props }) {
  return <div className={cn('p-5 pt-2', className)} {...props} />;
}
