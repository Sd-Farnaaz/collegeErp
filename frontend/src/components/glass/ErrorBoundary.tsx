import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { GlassButton, GlassCard } from './GlassPrimitives';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected UI error.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('MACA ERP ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen campus-bg-layer flex items-center justify-center p-6">
          <GlassCard variant="warn" padding="lg" className="max-w-md text-center">
            <div className="w-12 h-12 rounded-2xl bg-status-red/30 border border-status-red/50 flex items-center justify-center text-[#FCA5A5] mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-ivory">Something went wrong</h2>
            <p className="text-xs text-ivory-muted mt-2">{this.state.message}</p>
            <div className="mt-5 flex justify-center gap-2">
              <GlassButton
                variant="gold"
                icon={<RotateCcw className="w-4 h-4" />}
                onClick={() => window.location.reload()}
              >
                Reload Workspace
              </GlassButton>
            </div>
          </GlassCard>
        </div>
      );
    }
    return this.props.children;
  }
}
