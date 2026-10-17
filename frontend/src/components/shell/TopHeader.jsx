import React from 'react';
import { Shield, RefreshCw } from 'lucide-react';
import NodeTelemetryBadge from './NodeTelemetryBadge';

/**
 * TopHeader: Command-center navigation bar with node status and environment diagnostics.
 * Fully responsive for mobile displays down to 320px width.
 */
export default function TopHeader({
  nodeStatus = 'nominal',
  latencyMs = 3,
  isRefreshing = false,
  onRefresh,
}) {
  return (
    <header className="sticky top-0 z-50 w-full bg-synchro-subtle border-b border-synchro-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand & Subtitle */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded bg-synchro-card border border-synchro-border flex items-center justify-center text-synchro-cyan shrink-0">
            <Shield className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold tracking-wider text-base text-synchro-textMain">
                SYNCHRO<span className="text-synchro-cyan">GOV</span>
              </span>
              <span className="hidden sm:inline-block px-1.5 py-0.2 rounded text-[10px] font-mono font-semibold bg-synchro-card text-synchro-cyan border border-synchro-border">
                COMMAND
              </span>
            </div>
            <p className="text-xs text-synchro-textMuted font-mono truncate hidden sm:block">
              State Operations Telemetry & Citizen Delivery
            </p>
          </div>
        </div>

        {/* Node Telemetry & Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <NodeTelemetryBadge status={nodeStatus} latencyMs={latencyMs} />

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Refresh node telemetry"
              className="p-2 rounded bg-synchro-card hover:bg-synchro-elevated text-synchro-textMuted hover:text-synchro-cyan border border-synchro-border transition-colors disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-synchro-cyan focus-visible:outline-none"
              title="Refresh telemetry"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-synchro-cyan' : ''}`} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
