import React from 'react';
import { Button } from '@/components/ui/button';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('SYNERGIA UI ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] px-4">
          <div className="max-w-md w-full rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
            <h1 className="text-lg font-semibold text-[var(--text)]">Something went wrong</h1>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              The interface encountered an unexpected rendering issue. Reload to recover cleanly.
            </p>
            {this.state.error?.message && (
              <pre className="mt-3 max-h-28 overflow-auto rounded-[var(--radius-sm)] bg-[var(--surface-muted)] p-2 text-xs text-[var(--text-muted)]">
                {this.state.error.message}
              </pre>
            )}
            <div className="mt-5 flex gap-3">
              <Button onClick={() => window.location.reload()}>Reload page</Button>
              <Button
                variant="outline"
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.assign('/');
                }}
              >
                Return home
              </Button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
