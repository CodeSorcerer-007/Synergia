import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const ToastContext = createContext({ notify: () => {} });

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(({ title, description, tone = 'info', duration = 4200 }) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
    if (duration > 0) {
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, duration);
    }
  }, []);

  const value = useMemo(() => ({ notify }), [notify]);

  const toneIcon = {
    success: (
      <CheckCircle2 className="h-4 w-4 text-[var(--success)] shrink-0 mt-0.5" aria-hidden="true" />
    ),
    danger: (
      <AlertTriangle className="h-4 w-4 text-[var(--danger)] shrink-0 mt-0.5" aria-hidden="true" />
    ),
    info: <Info className="h-4 w-4 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />,
  };

  const toneBorder = {
    success: 'border-[var(--success-border)]',
    danger: 'border-[var(--danger-border)]',
    info: 'border-[var(--border-strong)]',
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[var(--z-toast)] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 pointer-events-none"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === 'danger' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex items-start gap-2.5 rounded-[var(--radius-lg)] border bg-[var(--bg-elevated)] p-3.5 text-sm shadow-[var(--shadow-lg)] animate-synergia-toast',
              toneBorder[t.tone] || toneBorder.info
            )}
          >
            {toneIcon[t.tone] || toneIcon.info}
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[var(--text-primary)]">{t.title}</p>
              {t.description ? (
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t.description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-xs)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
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

export function PageSkeleton({ rows = 4 }) {
  return (
    <div
      className="space-y-4 motion-safe:animate-pulse"
      aria-busy="true"
      aria-label="Loading content"
    >
      <div className="h-8 w-64 rounded-[var(--radius-md)] bg-[var(--bg-subtle)]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="h-44 rounded-[var(--radius-lg)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
          >
            <div className="h-3 w-24 rounded bg-[var(--bg-subtle)]" />
            <div className="mt-4 h-5 w-3/4 rounded bg-[var(--bg-subtle)]" />
            <div className="mt-3 h-3 w-full rounded bg-[var(--bg-subtle)]" />
            <div className="mt-2 h-3 w-2/3 rounded bg-[var(--bg-subtle)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 6, columns = 'sm:grid-cols-2 lg:grid-cols-3' }) {
  return (
    <div
      className={cn('grid gap-4 motion-safe:animate-pulse', columns)}
      aria-busy="true"
      aria-label="Loading list"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex h-52 flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
        >
          <div className="space-y-3">
            <div className="flex justify-between">
              <div className="h-4 w-20 rounded bg-[var(--bg-subtle)]" />
              <div className="h-4 w-24 rounded bg-[var(--bg-subtle)]" />
            </div>
            <div className="h-5 w-4/5 rounded bg-[var(--bg-subtle)]" />
            <div className="h-3 w-full rounded bg-[var(--bg-subtle)]" />
            <div className="h-3 w-2/3 rounded bg-[var(--bg-subtle)]" />
          </div>
          <div className="flex justify-between border-t border-[var(--border-hairline)] pt-3">
            <div className="h-3 w-20 rounded bg-[var(--bg-subtle)]" />
            <div className="h-3 w-12 rounded bg-[var(--bg-subtle)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, description, action, className }) {
  return (
    <Card className={cn('px-6 py-10 text-center', className)}>
      {icon ? (
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
          {icon}
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      {description ? (
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </Card>
  );
}

export function ErrorState({ title = 'Unable to load section', message, onRetry }) {
  return (
    <Card className="border-[var(--danger-border)] bg-[var(--danger-soft)] p-6" role="alert">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--danger)]"
            aria-hidden="true"
          />
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {message || 'An unexpected error occurred while contacting SYNERGIA.'}
            </p>
          </div>
        </div>
        {onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        ) : null}
      </div>
    </Card>
  );
}

export function InlineAlert({ tone = 'info', title, description, action, className }) {
  const styles = {
    info: 'border-[var(--info-border)] bg-[var(--info-soft)]',
    warning: 'border-[var(--warning-border)] bg-[var(--warning-soft)]',
    danger: 'border-[var(--danger-border)] bg-[var(--danger-soft)]',
    success: 'border-[var(--success-border)] bg-[var(--success-soft)]',
  };

  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'flex flex-col gap-2 rounded-[var(--radius-md)] border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between',
        styles[tone] || styles.info,
        className
      )}
    >
      <div className="min-w-0">
        {title ? <p className="font-medium text-[var(--text-primary)]">{title}</p> : null}
        {description ? (
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
