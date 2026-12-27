import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error) {
    // Keep error details inspectable in DevTools console
    console.error('TrendPulse ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#070B14] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl border border-rose-500/35 bg-[#0D1424] p-7 text-center space-y-4 shadow-2xl">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center">
              <AlertTriangle className="w-7 h-7 text-rose-400" />
            </div>
            <h1 className="font-display text-xl font-bold">Something went wrong</h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              Your saved folders in IndexedDB are safe. Try reloading TrendPulse or re-uploading a clean CSV/Excel file.
            </p>
            {this.state.message && (
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 text-[11px] font-mono text-rose-300 break-words">
                {this.state.message}
              </div>
            )}
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
            >
              <RotateCcw className="w-4 h-4" /> Reload TrendPulse
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
