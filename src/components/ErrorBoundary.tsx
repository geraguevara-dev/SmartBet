import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Copy } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Critical Error:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleCopyError = () => {
    const errorText = `
Error: ${this.state.error?.message}
Stack: ${this.state.error?.stack}
Component Stack: ${this.state.errorInfo?.componentStack}
    `.trim();

    navigator.clipboard.writeText(errorText);
  };

  private handleReset = () => {
    if (confirm('This will reset all app data. Are you sure?')) {
      localStorage.clear();
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
          <div className="max-w-md w-full glass-panel p-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/20 flex items-center justify-center">
              <AlertTriangle className="text-red-400" size={32} />
            </div>

            <h1 className="text-2xl font-bold text-red-400 mb-2">
              System Critical
            </h1>

            <p className="text-slate-400 mb-4">
              An unexpected error occurred. Your data is safe.
            </p>

            {/* Error details */}
            <div className="bg-slate-900/50 rounded-lg p-3 mb-4 text-left">
              <p className="text-xs text-slate-500 mb-1">Error Message:</p>
              <p className="text-sm text-red-300 font-mono break-all">
                {this.state.error?.message || 'Unknown error'}
              </p>
            </div>

            {/* Actions */}
            <div className="space-y-2">
              <button
                onClick={this.handleReload}
                className="w-full glass-button py-3 flex items-center justify-center gap-2"
              >
                <RefreshCw size={18} />
                Reload Application
              </button>

              <button
                onClick={this.handleCopyError}
                className="w-full glass-button-secondary py-3 flex items-center justify-center gap-2"
              >
                <Copy size={18} />
                Copy Error Log
              </button>

              <button
                onClick={this.handleReset}
                className="w-full py-3 text-red-400 text-sm hover:text-red-300 transition-colors"
              >
                Factory Reset (Last Resort)
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
