import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  public reset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 my-4 border border-destructive/20 rounded-xl bg-destructive/5 text-destructive space-y-4">
          <div className="flex items-center gap-2 font-semibold text-lg">
            <AlertCircle className="h-5 w-5" />
            <span>{this.props.fallbackTitle || 'Search failed'}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {this.props.fallbackMessage || this.state.error?.message || 'An unexpected error occurred while searching or rendering.'}
          </p>
          <div className="flex gap-2">
            <Button variant="default" size="sm" onClick={this.reset} className="flex items-center gap-1.5">
              <RefreshCw className="h-4 w-4" /> Try Again
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
              Reload
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
