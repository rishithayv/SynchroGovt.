import React from 'react';
import { Database, ShieldCheck, Activity, AlertOctagon } from 'lucide-react';

/**
 * NodeTelemetryBadge: Compact state indicator in the top command bar
 * showing local SQLite WAL sync state and cryptographic audit seal status.
 */
export default function NodeTelemetryBadge({
  status = 'nominal', // nominal | degraded | offline
  walMode = 'WAL',
  hashChain = 'SEALED',
  latencyMs = 4,
  className = '',
}) {
  const isNominal = status === 'nominal';
  const isDegraded = status === 'degraded';

  const dotColor = isNominal
    ? 'bg-synchro-emerald'
    : isDegraded
    ? 'bg-synchro-amber'
    : 'bg-synchro-rose';

  const textColor = isNominal
    ? 'text-synchro-emerald'
    : isDegraded
    ? 'text-synchro-amber'
    : 'text-synchro-rose';

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1 rounded bg-synchro-container border border-synchro-border text-xs font-mono ${className}`}
      title={`Node Status: ${status.toUpperCase()} | SQLite Mode: ${walMode} | SHA-256 Chain: ${hashChain}`}
    >
      <div className="flex items-center gap-1.5">
        <span className={`w-2 h-2 rounded-full ${dotColor} ${isNominal ? 'animate-pulse' : ''}`} />
        <span className={`font-semibold tracking-wider ${textColor}`}>
          {isNominal ? 'NODE SYNCED' : isDegraded ? 'NODE DEGRADED' : 'NODE OFFLINE'}
        </span>
      </div>

      <span className="text-synchro-border">|</span>

      <div className="hidden sm:flex items-center gap-1 text-synchro-textMuted">
        <Database className="w-3 h-3 text-synchro-cyan/70" />
        <span>{walMode}</span>
      </div>

      <span className="hidden sm:inline text-synchro-border">|</span>

      <div className="hidden md:flex items-center gap-1 text-synchro-textMuted">
        <ShieldCheck className="w-3 h-3 text-synchro-emerald/70" />
        <span>SHA-256 {hashChain}</span>
      </div>

      {latencyMs !== null && (
        <>
          <span className="hidden lg:inline text-synchro-border">|</span>
          <div className="hidden lg:flex items-center gap-1 text-synchro-textMuted">
            <Activity className="w-3 h-3 text-synchro-cyan/70" />
            <span>{latencyMs}ms</span>
          </div>
        </>
      )}
    </div>
  );
}
