import { cn } from '@/lib/utils';

/**
 * Styled text input matching the SYNERGIA hairline border token system.
 * @param {import('react').InputHTMLAttributes<HTMLInputElement> & { ref?: import('react').Ref<HTMLInputElement> }} props
 */
export function Input({ className, type = 'text', ref, ...props }) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-9 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
}

/**
 * Styled multi-line textarea.
 * @param {import('react').TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: import('react').Ref<HTMLTextAreaElement> }} props
 */
export function Textarea({ className, ref, ...props }) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-[88px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
}

/**
 * Accessible form label.
 * @param {import('react').LabelHTMLAttributes<HTMLLabelElement>} props
 */
export function Label({ className, ...props }) {
  return (
    <label
      className={cn('text-sm font-medium leading-none text-[var(--text-primary)]', className)}
      {...props}
    />
  );
}
