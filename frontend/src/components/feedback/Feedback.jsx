import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const ToastContext = createContext({ toast: () => {} });

/**
 * Lightweight accessible toast notifications. Important data must always also appear inline in UI.
 * @param {{ children: import('react').ReactNode }} props
 */
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const dismiss = useCallback((id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    ({ title, description, variant = 'info', duration = 4500 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      if (duration > 0) {
        window.setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss]
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-lg border bg-[var(--bg-surface)] p-3.5 shadow-lg',
              item.variant === 'danger'
                ? 'border-[var(--danger)]/40'
                : item.variant === 'success'
                  ? 'border-[var(--success)]/40'
                  : 'border-[var(--border-hairline)]'
            )}
          >
            {item.variant === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
            ) : item.variant === 'danger' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger)]" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[var(--text-primary)]">{item.title}</p>
              {item.description ? (
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{item.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

export function PageSkeleton({ rows = 4, cards }) {
  const count = cards ?? rows;
  return (
    <div className="space-y-4 py-4" aria-busy="true" aria-label="Loading content">
      <div className="h-7 w-56 animate-pulse rounded bg-[var(--bg-subtle)]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="h-40 animate-pulse rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
          >
            <div className="h-4 w-24 rounded bg-[var(--bg-subtle)]" />
            <div className="mt-3 h-5 w-3/4 rounded bg-[var(--bg-subtle)]" />
            <div className="mt-2 h-4 w-full rounded bg-[var(--bg-subtle)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-12 text-center">
      {Icon ? (
        <div className="mb-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2.5 text-[var(--text-secondary)]">
          <Icon className="h-5 w-5" />
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load data',
  error,
  message: explicitMessage,
  onRetry,
}) {
  const message =
    explicitMessage ||
    error?.detail ||
    error?.message ||
    'An unexpected communication error occurred.';
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-4 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] p-5 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--danger)]" />
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{message}</p>
          {error?.traceId ? (
            <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
              Trace: {error.traceId}
            </p>
          ) : null}
        </div>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      ) : null}
    </div>
  );
}

export function InlineAlert({ variant, tone, title, description, action, children, className }) {
  const effectiveVariant = variant || tone || 'info';
  const styles =
    effectiveVariant === 'danger'
      ? 'border-[var(--danger)]/30 bg-[var(--danger-soft)] text-[var(--text-primary)]'
      : effectiveVariant === 'warning'
        ? 'border-[var(--warning)]/35 bg-[var(--warning-soft)] text-[var(--text-primary)]'
        : effectiveVariant === 'success'
          ? 'border-[var(--success)]/30 bg-[var(--success-soft)] text-[var(--text-primary)]'
          : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)]';

  const body = description ?? children;
  return (
    <div
      role={effectiveVariant === 'danger' ? 'alert' : 'note'}
      className={cn(
        'flex flex-col gap-3 rounded-md border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between',
        styles,
        className
      )}
    >
      <div className="min-w-0 flex-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {body ? (
          <div className={cn(title ? 'mt-1' : '', 'text-[var(--text-secondary)]')}>{body}</div>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
