import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BriefReady ErrorBoundary caught error:', error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <section className="panel" role="alert" style={{ margin: 'var(--space-5) auto', maxWidth: '640px' }}>
          <h2 className="panel-title">
            {this.props.fallbackTitle ?? 'Something went wrong'}
          </h2>
          <p style={{ color: 'var(--ink-secondary)', marginTop: 'var(--space-2)' }}>
            {this.state.errorMessage}
          </p>
          <div className="header-actions" style={{ marginTop: 'var(--space-4)' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={this.handleRetry}>
              Try again
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
