import React from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Que App ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[hsl(var(--background))] text-[hsl(var(--foreground))] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-3xl p-8 text-center shadow-xl space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center mx-auto">
              <AlertTriangle size={32} />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold tracking-tight">Something went wrong</h2>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">
                An unexpected interface error occurred. We have isolated the issue to prevent affecting other services.
              </p>
            </div>

            {this.state.error?.message && (
              <div className="p-3 rounded-xl bg-[hsl(var(--muted)/0.5)] text-left font-mono text-[11px] text-[hsl(var(--destructive))] overflow-x-auto max-h-32 border border-[hsl(var(--border))]">
                {this.state.error.message}
              </div>
            )}

            <div className="flex items-center justify-center gap-3 pt-2">
              <Button variant="outline" size="sm" onClick={this.handleReload} className="gap-1.5 rounded-xl text-xs">
                <RotateCcw size={14} /> Refresh Page
              </Button>
              <Button size="sm" onClick={this.handleReset} className="gap-1.5 rounded-xl text-xs">
                <Home size={14} /> Back to Home
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
