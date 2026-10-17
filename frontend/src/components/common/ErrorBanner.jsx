import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function ErrorBanner({ message, onRetry, className = '' }) {
  if (!message) return null;

  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-lg bg-synchro-rose/10 border border-synchro-rose/30 text-synchro-textMain ${className}`}
      role="alert"
    >
      <AlertCircle className="w-5 h-5 text-synchro-rose shrink-0 mt-0.5" />
      <div className="flex-1 text-sm">
        <h4 className="font-semibold text-synchro-rose">Node Communication Alert</h4>
        <p className="text-synchro-textMuted mt-0.5 font-mono text-xs">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-synchro-card hover:bg-synchro-elevated text-xs font-mono font-medium text-synchro-cyan border border-synchro-border hover:border-synchro-cyan transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
