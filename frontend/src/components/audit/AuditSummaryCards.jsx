import React from 'react';
import { ShieldCheck, ShieldAlert, Cpu, Users, Activity, Database } from 'lucide-react';

/**
 * AuditSummaryCards: Renders high-level immutable ledger telemetry based strictly
 * on genuine database aggregates returned by the backend.
 */
export default function AuditSummaryCards({
  summary,
  totalRecords = 0,
  isChainValid = true,
  consensusEngine = 'M4_LOCAL_DETERMINISTIC',
  ledgerChainRoot = '0000000000000000000000000000000000000000000000000000000000000000',
}) {
  const totalEvents = summary?.total_events ?? totalRecords;
  const categoryCounts = summary?.category_counts || {};
  const statusCounts = summary?.status_counts || {};
  const uniqueActors = summary?.unique_actors ?? 0;

  const serviceCount = categoryCounts.SERVICE || 0;
  const officerCount = categoryCounts.OFFICER || 0;
  const citizenCount = categoryCounts.CITIZEN || 0;

  const successCount = statusCounts.SUCCESS || 0;
  const warningCount = statusCounts.WARNING || 0;
  const triggeredCount = statusCounts.TRIGGERED || 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* 1. Total Events */}
      <div className="p-4 rounded-lg bg-synchro-card border border-synchro-border shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs font-mono text-synchro-textMuted mb-2">
          <span>IMMUTABLE EVENTS</span>
          <Database className="w-4 h-4 text-synchro-cyan" aria-hidden="true" />
        </div>
        <div className="text-2xl font-bold font-mono text-synchro-textMain">
          {totalEvents.toLocaleString()}
        </div>
        <div className="mt-2 text-[11px] font-mono text-synchro-emerald flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-synchro-emerald" />
          <span>Sequential SHA-256 Ledger</span>
        </div>
      </div>

      {/* 2. Cryptographic Chain Status */}
      <div className="p-4 rounded-lg bg-synchro-card border border-synchro-border shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs font-mono text-synchro-textMuted mb-2">
          <span>CHAIN INTEGRITY</span>
          {isChainValid ? (
            <ShieldCheck className="w-4 h-4 text-synchro-emerald" aria-hidden="true" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-synchro-rose" aria-hidden="true" />
          )}
        </div>
        <div className="text-xl font-bold font-mono">
          {isChainValid ? (
            <span className="text-synchro-emerald">INTACT & SEALED</span>
          ) : (
            <span className="text-synchro-rose">TAMPER DETECTED</span>
          )}
        </div>
        <div className="mt-2 text-[11px] font-mono text-synchro-textDim truncate" title={`Root: ${ledgerChainRoot}`}>
          Root: {ledgerChainRoot.substring(0, 16)}...
        </div>
      </div>

      {/* 3. Persona Distribution */}
      <div className="p-4 rounded-lg bg-synchro-card border border-synchro-border shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs font-mono text-synchro-textMuted mb-2">
          <span>ACTOR PERSONAS</span>
          <Users className="w-4 h-4 text-synchro-cyan" aria-hidden="true" />
        </div>
        <div className="grid grid-cols-3 gap-2 text-center my-1 font-mono">
          <div className="p-1 rounded bg-synchro-elevated border border-synchro-border/60">
            <div className="text-[10px] text-synchro-cyan">SVC</div>
            <div className="text-xs font-bold text-synchro-textMain">{serviceCount}</div>
          </div>
          <div className="p-1 rounded bg-synchro-elevated border border-synchro-border/60">
            <div className="text-[10px] text-[#b388ff]">OFR</div>
            <div className="text-xs font-bold text-synchro-textMain">{officerCount}</div>
          </div>
          <div className="p-1 rounded bg-synchro-elevated border border-synchro-border/60">
            <div className="text-[10px] text-[#4fc3f7]">CTZ</div>
            <div className="text-xs font-bold text-synchro-textMain">{citizenCount}</div>
          </div>
        </div>
        <div className="text-[11px] font-mono text-synchro-textMuted">
          {uniqueActors} Distinct Actor Entities
        </div>
      </div>

      {/* 4. Execution Telemetry */}
      <div className="p-4 rounded-lg bg-synchro-card border border-synchro-border shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs font-mono text-synchro-textMuted mb-2">
          <span>EXECUTION RESULTS</span>
          <Activity className="w-4 h-4 text-synchro-cyan" aria-hidden="true" />
        </div>
        <div className="flex items-center gap-2 text-xs font-mono my-1">
          <span className="px-2 py-0.5 rounded bg-synchro-emerald/15 text-synchro-emerald border border-synchro-emerald/30">
            {successCount} SUCCESS
          </span>
          {triggeredCount > 0 && (
            <span className="px-2 py-0.5 rounded bg-synchro-cyan/15 text-synchro-cyan border border-synchro-cyan/30">
              {triggeredCount} TRIG
            </span>
          )}
          {warningCount > 0 && (
            <span className="px-2 py-0.5 rounded bg-synchro-amber/15 text-synchro-amber border border-synchro-amber/30">
              {warningCount} WARN
            </span>
          )}
        </div>
        <div className="text-[11px] font-mono text-synchro-textDim truncate">
          Engine: {consensusEngine}
        </div>
      </div>
    </div>
  );
}
