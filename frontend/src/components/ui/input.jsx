import { cloneElement, isValidElement, useId, useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

const fieldBaseClass =
  'flex w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-[var(--shadow-xs)] transition-colors duration-150 focus-visible:outline-none focus-visible:border-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]/20 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[var(--danger)] aria-[invalid=true]:focus-visible:ring-[var(--danger)]/20';

export function Label({ className, ...props }) {
  return (
    <label
      className={cn(
        'block text-xs font-medium tracking-[0.01em] text-[var(--text-primary)]',
        className
      )}
      {...props}
    />
  );
}

export function Input({ className, type = 'text', error, ref, ...props }) {
  return (
    <input
      ref={ref}
      type={type}
      aria-invalid={error ? 'true' : props['aria-invalid']}
      className={cn(fieldBaseClass, 'h-9 px-3 py-1.5', className)}
      {...props}
    />
  );
}

export function PasswordInput({ className, error, ref, ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        ref={ref}
        type={visible ? 'text' : 'password'}
        aria-invalid={error ? 'true' : props['aria-invalid']}
        className={cn(fieldBaseClass, 'h-9 pl-3 pr-10 py-1.5', className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        className="absolute inset-y-0 right-0 flex w-9 items-center justify-center rounded-r-[var(--radius-md)] text-[var(--text-muted)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
        aria-label={visible ? 'Hide characters' : 'Reveal characters'}
        aria-pressed={visible}
      >
        {visible ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export function Textarea({ className, error, ref, ...props }) {
  return (
    <textarea
      ref={ref}
      aria-invalid={error ? 'true' : props['aria-invalid']}
      className={cn(fieldBaseClass, 'min-h-[96px] px-3 py-2 leading-relaxed', className)}
      {...props}
    />
  );
}

export function SelectNative({ className, children, error, ref, ...props }) {
  return (
    <select
      ref={ref}
      aria-invalid={error ? 'true' : props['aria-invalid']}
      className={cn(fieldBaseClass, 'h-9 px-3 py-1.5 cursor-pointer', className)}
      {...props}
    >
      {children}
    </select>
  );
}

export function Checkbox({ className, error, ref, ...props }) {
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-invalid={error ? 'true' : props['aria-invalid']}
      className={cn(
        'h-4 w-4 shrink-0 rounded-[var(--radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-surface)] accent-[var(--accent)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1',
        className
      )}
      {...props}
    />
  );
}

export function FormField({ label, htmlFor, error, hint, required = false, labelAside, children }) {
  const generatedId = useId();
  const baseId = htmlFor || generatedId;
  const errorId = `${baseId}-error`;
  const hintId = `${baseId}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  let enhancedChildren = children;
  if (isValidElement(children) && (describedBy || error)) {
    const existingDescribedBy = children.props?.['aria-describedby'];
    const mergedDescribedBy =
      [existingDescribedBy, describedBy].filter(Boolean).join(' ') || undefined;
    const nextProps = {};
    if (mergedDescribedBy) {
      nextProps['aria-describedby'] = mergedDescribedBy;
    }
    if (error && children.props?.['aria-invalid'] === undefined) {
      nextProps['aria-invalid'] = 'true';
    }
    enhancedChildren = cloneElement(children, nextProps);
  }

  return (
    <div className="space-y-1.5">
      {label ? (
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={htmlFor}>
            {label}
            {required ? (
              <span className="ml-0.5 text-[var(--danger)]" aria-hidden="true">
                *
              </span>
            ) : null}
          </Label>
          {labelAside}
        </div>
      ) : null}
      {enhancedChildren}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-xs text-[var(--danger)]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-[var(--text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
