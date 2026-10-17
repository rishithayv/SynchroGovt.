import React from 'react';
import { Inbox } from 'lucide-react';

/**
 * EmptyState: Command-center placeholder when telemetry logs, queue lists,
 * or search queries return zero results.
 */
export default function EmptyState({
  icon: Icon = Inbox,
  title = 'No Records Found',
  description = 'No active telemetry or records match the specified query parameters.',
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center p-8 rounded-lg border border-dashed border-synchro-border bg-synchro-subtle/50 text-center ${className}`}
      role="region"
      aria-label={title}
    >
      <div className="w-12 h-12 rounded-lg bg-synchro-card flex items-center justify-center text-synchro-cyan/70 border border-synchro-border mb-3">
        <Icon className="w-6 h-6" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-synchro-textMain">{title}</h3>
      <p className="mt-1 text-xs text-synchro-textMuted max-w-sm font-sans">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-3 py-1.5 text-xs font-mono font-medium rounded bg-synchro-card text-synchro-cyan hover:bg-synchro-elevated hover:border-synchro-cyan border border-synchro-border transition-colors focus-visible:ring-2 focus-visible:ring-synchro-cyan focus-visible:outline-none"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
