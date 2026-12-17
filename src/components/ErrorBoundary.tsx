import React from 'react';
import { AlertTriangle, ChevronDown, Copy, RefreshCw, Check } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
  showTrace: boolean;
  copied: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    errorInfo: null,
    showTrace: false,
    copied: false,
  };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    this.setState({ error, errorInfo });
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleCopyStack = async () => {
    const payload = {
      app_error_code: 'ERR_ROOT_BOUNDARY',
      message: this.state.error?.message || 'Unknown render crash',
      stack: this.state.error?.stack || '',
      component_stack: this.state.errorInfo?.componentStack || '',
      timestamp_utc: new Date().toISOString(),
      route: window.location.href,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      this.setState({ copied: true });
      setTimeout(() => this.setState({ copied: false }), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-[100dvh] w-full bg-[#07080c] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-rose-700/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="liquid-glass-danger w-full max-w-lg rounded-3xl p-6 space-y-5 relative z-10">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-2xl bg-rose-500/20 border border-rose-400/30 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-5 w-5 text-rose-300" />
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-rose-300">
                Application Recovery
              </p>
              <h1 className="font-display text-2xl text-stone-50 mt-0.5 tracking-editorial">
                Skill Share hit an unexpected error
              </h1>
              <p className="text-sm text-stone-300 mt-1">
                {this.state.error?.message ||
                  'A runtime rendering error interrupted this screen.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="min-h-[44px] px-5 rounded-2xl bg-stone-100 hover:bg-white text-stone-950 font-semibold text-sm flex items-center gap-2 transition active:scale-[0.97] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Reload App
            </button>

            <button
              type="button"
              onClick={() =>
                this.setState((prev) => ({ showTrace: !prev.showTrace }))
              }
              className="min-h-[44px] px-4 rounded-2xl bg-white/[0.06] hover:bg-white/10 border border-white/12 text-stone-200 font-medium text-sm flex items-center gap-2 transition cursor-pointer"
            >
              <span>Stack Trace</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  this.state.showTrace ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {this.state.showTrace && (
            <div className="liquid-glass-inner rounded-[18px] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-rose-300">
                  ERR_ROOT_BOUNDARY
                </span>
                <button
                  type="button"
                  onClick={this.handleCopyStack}
                  className="min-h-[36px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-stone-200 flex items-center gap-1.5 cursor-pointer"
                >
                  {this.state.copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Trace
                    </>
                  )}
                </button>
              </div>
              <pre className="text-[11px] leading-relaxed font-mono text-stone-300 overflow-x-auto max-h-56 whitespace-pre-wrap break-words">
                {this.state.error?.stack || 'No stack trace available.'}
                {this.state.errorInfo?.componentStack
                  ? `\n\nComponent Stack:${this.state.errorInfo.componentStack}`
                  : ''}
              </pre>
            </div>
          )}
        </div>
      </div>
    );
  }
}
