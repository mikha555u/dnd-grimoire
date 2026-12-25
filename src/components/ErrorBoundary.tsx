import React from 'react';

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-canvas)] text-[var(--fg-primary)]">
          <div className="max-w-md w-full rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-6 space-y-4">
            <h1 className="font-display text-xl font-bold text-[var(--status-danger)]">
              Произошла ошибка интерфейса
            </h1>
            <p className="text-xs text-[var(--fg-secondary)] leading-relaxed break-words">
              {this.state.error.message || 'Непредвиденная ошибка рендера.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
              >
                Перезагрузить страницу
              </button>
              <button
                type="button"
                onClick={() => this.setState({ error: null })}
                className="btn-chamfer btn-chamfer-sm text-xs"
              >
                Попробовать продолжить
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
