import React from 'react';
import { ShieldAlert, Database, Cpu, Lock } from 'lucide-react';

/**
 * SyntheticEnvBanner: Clearly visible disclaimer banner identifying the synthetic demo environment.
 * Complies with strict governance requiring visible non-PII labeling.
 */
export default function SyntheticEnvBanner({ className = '' }) {
  return (
    <aside
      className={`rounded-lg border border-synchro-cyan/30 bg-synchro-container/90 p-4 shadow-sm ${className}`}
      aria-label="Synthetic demo environment disclaimer"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div className="mt-0.5 rounded bg-synchro-card p-1.5 text-synchro-cyan border border-synchro-border shrink-0">
            <ShieldAlert className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-synchro-cyan">
                Synthetic Demo Environment
              </span>
              <span className="rounded bg-synchro-card px-2 py-0.5 text-[10px] font-mono font-medium text-synchro-emerald border border-synchro-emerald/30">
                Zero PII Recorded
              </span>
              <span className="rounded bg-synchro-card px-2 py-0.5 text-[10px] font-mono font-medium text-synchro-textMuted border border-synchro-border">
                Air-Gapped Local Stack (₹0 Budget)
              </span>
            </div>
            <p className="mt-1 text-xs text-synchro-textMuted font-sans">
              All application dossiers, citizen identifiers, stage dwell latencies, and audit ledger entries in this platform are procedurally generated synthetic fixtures. No real citizen data is collected or transmitted.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono text-synchro-textMuted">
          <div className="flex items-center gap-1">
            <Database className="w-3.5 h-3.5 text-synchro-cyan" aria-hidden="true" />
            <span>SQLite WAL</span>
          </div>
          <span className="text-synchro-border">|</span>
          <div className="flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-synchro-emerald" aria-hidden="true" />
            <span>SHA-256 Ledger</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
