import * as AvatarPrimitive from '@radix-ui/react-avatar';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import {
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  FileCheck2,
  AlertCircle,
  FlaskConical,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

/* --------------------------------------------------------------------------
   Surface Cards
   -------------------------------------------------------------------------- */

export function Card({ className, variant = 'default', ...props }) {
  const variants = {
    default:
      'rounded-[var(--radius-lg)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-xs)]',
    subtle:
      'rounded-[var(--radius-lg)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]',
    elevated:
      'rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-[var(--shadow-sm)]',
    interactive:
      'rounded-[var(--radius-lg)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-xs)] transition-[border-color,box-shadow,transform] duration-150 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-sm)]',
  };

  return <div className={cn(variants[variant] || variants.default, className)} {...props} />;
}

export function CardHeader({ className, ...props }) {
  return <div className={cn('p-5 pb-3 space-y-1', className)} {...props} />;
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
  return (
    <p
      className={cn('text-sm leading-relaxed text-[var(--text-secondary)]', className)}
      {...props}
    />
  );
}

export function CardContent({ className, ...props }) {
  return <div className={cn('p-5 pt-0', className)} {...props} />;
}

export function CardFooter({ className, ...props }) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] px-5 py-3',
        className
      )}
      {...props}
    />
  );
}

export function Separator({ className, orientation = 'horizontal', ...props }) {
  return (
    <div
      role="separator"
      aria-orientation={orientation}
      className={cn(
        orientation === 'vertical'
          ? 'h-full w-px bg-[var(--border-hairline)]'
          : 'h-px w-full bg-[var(--border-hairline)]',
        className
      )}
      {...props}
    />
  );
}

/* --------------------------------------------------------------------------
   Badges & Verification Indicators
   -------------------------------------------------------------------------- */

export function statusToBadgeVariant(status) {
  const s = (status || '').toUpperCase();
  if (
    s === 'NOT_ACCEPTED' ||
    s.includes('REJECT') ||
    s.includes('RESTRICT') ||
    s.includes('DEACTIVAT') ||
    s.includes('DISPUT') ||
    s.includes('HIDDEN') ||
    s === 'BLOCKED' ||
    s === 'URGENT' ||
    s === 'HIGH' ||
    s === 'DEAD_LETTER' ||
    s.includes('FAIL')
  ) {
    return 'danger';
  }
  if (
    s === 'DRAFT' ||
    s === 'CLOSED' ||
    s === 'ARCHIVED' ||
    s === 'WITHDRAWN' ||
    s === 'UNAVAILABLE' ||
    s === 'CANCELLED' ||
    s === 'LOW'
  ) {
    return 'default';
  }
  if (s === 'UNVERIFIED' || s === 'SELF_REPORTED' || s === 'NONE') {
    return 'neutral';
  }
  if (
    s.includes('VERIFIED') ||
    s.includes('ACCEPT') ||
    s.includes('CONFIRMED') ||
    s === 'PUBLISHED' ||
    s === 'ACTIVE' ||
    s === 'DONE' ||
    s === 'COMPLETED' ||
    s === 'FINALIZED' ||
    s === 'RESOLVED' ||
    s === 'APPROVED' ||
    s === 'AVAILABLE'
  ) {
    return 'success';
  }
  if (
    s.includes('PENDING') ||
    s.includes('SHORTLIST') ||
    s.includes('IN_PROGRESS') ||
    s.includes('PROGRESS') ||
    s.includes('CLARIFICATION') ||
    s.includes('REVISION') ||
    s.includes('EVIDENCE') ||
    s === 'UNDER_REVIEW' ||
    s === 'IN_REVIEW' ||
    s === 'APPEALED' ||
    s === 'PAUSED' ||
    s === 'LIMITED' ||
    s === 'ESCALATED'
  ) {
    return 'warning';
  }
  return 'accent';
}

export function Badge({ className, variant = 'default', ...props }) {
  const variants = {
    default: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
    neutral: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
    accent: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]',
    success: 'bg-[var(--success-soft)] text-[var(--success)] border-[var(--success-border)]',
    verified: 'bg-[var(--success-soft)] text-[var(--success)] border-[var(--success-border)]',
    warning: 'bg-[var(--warning-soft)] text-[var(--warning)] border-[var(--warning-border)]',
    danger: 'bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger-border)]',
    info: 'bg-[var(--info-soft)] text-[var(--info)] border-[var(--info-border)]',
    outline: 'bg-transparent text-[var(--text-secondary)] border-[var(--border-strong)]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[var(--radius-sm)] border px-2 py-0.5 text-[11px] font-medium leading-4 tracking-[0.01em] whitespace-nowrap',
        variants[variant] || variants.default,
        className
      )}
      {...props}
    />
  );
}

const VERIFICATION_META = {
  PLATFORM_VERIFIED: {
    label: 'Platform Verified',
    variant: 'success',
    Icon: ShieldCheck,
  },
  VERIFIED: {
    label: 'Verified',
    variant: 'success',
    Icon: ShieldCheck,
  },
  PUBLISHER_CONFIRMED: {
    label: 'Publisher Confirmed',
    variant: 'accent',
    Icon: CheckCircle2,
  },
  EVIDENCE_ATTACHED: {
    label: 'Evidence Attached',
    variant: 'info',
    Icon: FileCheck2,
  },
  SELF_REPORTED: {
    label: 'Self Reported',
    variant: 'warning',
    Icon: AlertCircle,
  },
  UNVERIFIED: {
    label: 'Unverified',
    variant: 'default',
    Icon: AlertCircle,
  },
};

export function VerificationBadge({ status, showcase = false, showIcon = true, className }) {
  const key = (status || 'SELF_REPORTED').toUpperCase();
  const meta = VERIFICATION_META[key] || {
    label: String(key).replaceAll('_', ' '),
    variant: 'default',
    Icon: AlertCircle,
  };
  const Icon = showcase ? FlaskConical : meta.Icon;

  if (showcase) {
    return (
      <Badge
        variant="outline"
        className={className}
        title="Illustrative showcase record — not an independently verified real-world outcome"
      >
        {showIcon ? <Icon className="h-3 w-3 shrink-0" aria-hidden="true" /> : null}
        <span>Showcase · {meta.label}</span>
      </Badge>
    );
  }

  return (
    <Badge variant={meta.variant} className={className}>
      {showIcon ? <Icon className="h-3 w-3 shrink-0" aria-hidden="true" /> : null}
      <span>{meta.label}</span>
    </Badge>
  );
}

const SHOWCASE_LABELS = {
  challenge: 'Showcase Brief',
  organization: 'Sample Organization',
  solution: 'Illustrative Solution',
  workspace: 'Showcase Workspace',
  contribution: 'Showcase Record',
};

export function ShowcaseBadge({ kind = 'challenge', className }) {
  const label = SHOWCASE_LABELS[kind] || 'Showcase';
  return (
    <Badge
      variant="warning"
      className={className}
      title="Illustrative catalog data seeded to demonstrate platform workflows"
    >
      <FlaskConical className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
}

export function ShowcaseNotice({
  title = 'Illustrative showcase catalog',
  description = 'Entries marked Showcase or Sample Organization are seeded examples demonstrating SYNERGIA workflows — not independently verified real-world deployments. Real user-created organizations, briefs, and outcomes appear without showcase tags.',
  compact = false,
  className,
}) {
  return (
    <div
      role="note"
      aria-label={title}
      className={cn(
        'flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--warning-border)] bg-[var(--warning-soft)] text-[var(--text-primary)]',
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-xs sm:text-sm',
        className
      )}
    >
      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" aria-hidden="true" />
      <div className="min-w-0 space-y-0.5 leading-relaxed">
        <p className="font-medium text-[var(--text-primary)]">{title}</p>
        <p className="text-xs text-[var(--text-secondary)]">{description}</p>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Section Headers
   -------------------------------------------------------------------------- */

export function SectionHeader({ eyebrow, title, description, actions, className }) {
  return (
    <div
      className={cn('flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between', className)}
    >
      <div className="space-y-1">
        {eyebrow ? <p className="text-xs font-medium text-[var(--accent)]">{eyebrow}</p> : null}
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          {title}
        </h2>
        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div> : null}
    </div>
  );
}

/* --------------------------------------------------------------------------
   Avatar
   -------------------------------------------------------------------------- */

function getInitials(name) {
  if (!name) return 'SY';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

export function Avatar({ src, name, size = 'md', className }) {
  const sizes = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-7 w-7 text-[11px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-sm',
    xl: 'h-16 w-16 text-lg',
  };

  return (
    <AvatarPrimitive.Root
      className={cn(
        'relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full border border-[var(--border-hairline)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]',
        sizes[size] || sizes.md,
        className
      )}
    >
      {src ? (
        <AvatarPrimitive.Image
          src={src}
          alt={name || 'Avatar'}
          className="h-full w-full object-cover"
        />
      ) : null}
      <AvatarPrimitive.Fallback delayMs={100}>{getInitials(name)}</AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}

/* --------------------------------------------------------------------------
   Switch
   -------------------------------------------------------------------------- */

export function Switch({ className, ...props }) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] data-[state=checked]:border-[var(--accent)] data-[state=checked]:bg-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="pointer-events-none block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-150 data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0" />
    </SwitchPrimitive.Root>
  );
}

/* --------------------------------------------------------------------------
   Progress Bar
   -------------------------------------------------------------------------- */

export function ProgressBar({ value = 0, max = 100, tone = 'accent', label, className }) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));
  const tones = {
    accent: 'bg-[var(--accent)]',
    success: 'bg-[var(--success)]',
    warning: 'bg-[var(--warning)]',
    danger: 'bg-[var(--danger)]',
  };

  return (
    <div
      role="progressbar"
      aria-label={label || 'Progress'}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        'h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)] border border-[var(--border-hairline)]',
        className
      )}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-300 ease-out',
          tones[tone] || tones.accent
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/* --------------------------------------------------------------------------
   Pagination
   -------------------------------------------------------------------------- */

export function Pagination({ page = 0, totalPages = 1, totalElements, onPageChange, className }) {
  if (!totalPages || totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4',
        className
      )}
    >
      <p className="text-xs text-[var(--text-muted)] tnum">
        Page <span className="font-medium text-[var(--text-primary)]">{page + 1}</span> of{' '}
        <span className="font-medium text-[var(--text-primary)]">{totalPages}</span>
        {typeof totalElements === 'number' ? ` · ${totalElements} total` : ''}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 0}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page + 1 >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}

/* --------------------------------------------------------------------------
   KeyValueList
   -------------------------------------------------------------------------- */

export function KeyValueList({ items = [], className }) {
  return (
    <dl className={cn('divide-y divide-[var(--border-hairline)]', className)}>
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
          <dt className="text-[var(--text-muted)]">{item.label}</dt>
          <dd className="text-right font-medium text-[var(--text-primary)] tnum">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
