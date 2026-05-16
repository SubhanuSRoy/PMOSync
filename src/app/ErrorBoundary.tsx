import { Component, type ReactNode } from 'react';
import { recordDebug } from '@/lib/debugLog';

interface State {
  hasError: boolean;
}

/**
 * Top-level crash net. A render error anywhere below shows a recovery
 * screen instead of a white page, and the message lands in the debug log.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    recordDebug('error', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="font-medium text-text">Something went wrong.</p>
          <p className="text-sm text-text-muted">
            Your data is safe — it's stored locally on this device.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="text-sm text-primary underline"
          >
            Reload the app
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
