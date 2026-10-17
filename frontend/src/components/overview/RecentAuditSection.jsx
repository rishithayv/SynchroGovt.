import React from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  FileCheck2,
  Lock,
  RefreshCw,
  Hash,
} from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorBanner from '../common/ErrorBanner';
import EmptyState from '../common/EmptyState';
import StatusBadge from '../common/StatusBadge';

/**
 * RecentAuditSection: Sourced from GET /api/v1/audit/logs.
 * Displays cryptographic hash chain validity and recent immutable ledger events.
 */
export default function RecentAuditSection({
  auditData,
  isLoading,
  error,
  onRetry,
}) {
  if (isLoading) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-8"
        aria-label="Recent audit activity loading"
      >
        <LoadingSpinner label="Verifying SHA-256 cryptographic audit chain..." size="md" />
      </section>
    );
  }

  if (error) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-6"
        aria-label="Recent audit activity error"
      >
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-synchro-border">
          <h2 className="text-base font-semibold text-synchro-textMain">Immutable Audit Ledger</h2>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded bg-synchro-card text-synchro-cyan border border-synchro-border hover:bg-synchro-elevated"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}
        </div>
        <ErrorBanner message={error} onRetry={onRetry} />
      </section>
    );
  }

  const items = auditData?.items || [];
  const isChainValid = auditData?.is_chain_valid ?? true;
  const totalRecords = auditData?.total_records || 0;
  const consensusEngine = auditData?.consensus_engine || 'SHA-256 Chained SQLite (Local Mode)';

  if (!auditData || items.length === 0) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-6"
        aria-label="Recent audit activity empty"
      >
        <EmptyState
          icon={FileCheck2}
          title="No Audit Records Available"
          description="The immutable audit ledger returned no logged operations."
          actionLabel="Query Ledger"
          onAction={onRetry}
        />
      </section>
    );
  }

  return (
    <section
      className="rounded-lg border border-synchro-border bg-synchro-container p-5 shadow-sm space-y-4"
      aria-label="Recent immutable audit activity"
    >
      {/* Header & Hash Chain Seal Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-synchro-border gap-3">
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-synchro-emerald" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-synchro-textMain">
              Recent Immutable Audit Activity
            </h2>
            <p className="text-xs text-synchro-textMuted font-mono">
              Consensus: {consensusEngine} // Total Ledger Records: {totalRecords.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Cryptographic Chain Integrity Pill */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-semibold border ${
              isChainValid
                ? 'bg-synchro-emerald/10 text-synchro-emerald border-synchro-emerald/30'
                : 'bg-synchro-rose/10 text-synchro-rose border-synchro-rose/30'
            }`}
          >
            {isChainValid ? (
              <ShieldCheck className="w-4 h-4 text-synchro-emerald" aria-hidden="true" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-synchro-rose" aria-hidden="true" />
            )}
            <span>{isChainValid ? 'SHA-256 CHAIN INTACT' : 'CHAIN TAMPER DETECTED'}</span>
          </div>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded bg-synchro-card text-synchro-cyan border border-synchro-border hover:bg-synchro-elevated transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          )}
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="overflow-x-auto rounded-lg border border-synchro-border bg-synchro-card">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-synchro-subtle border-b border-synchro-border text-synchro-textDim uppercase text-[10px]">
            <tr>
              <th scope="col" className="px-3 py-2">Event ID</th>
              <th scope="col" className="px-3 py-2">Timestamp</th>
              <th scope="col" className="px-3 py-2">Actor Entity</th>
              <th scope="col" className="px-3 py-2">Category</th>
              <th scope="col" className="px-3 py-2">Event Type</th>
              <th scope="col" className="px-3 py-2">Target Node</th>
              <th scope="col" className="px-3 py-2 text-right">Cryptographic Seal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-synchro-border/50 text-synchro-textMain">
            {items.map((log) => {
              const shortHash = log.sha256 ? `${log.sha256.substring(0, 10)}...` : 'N/A';
              return (
                <tr key={log.id} className="hover:bg-synchro-elevated/40 transition-colors">
                  <td className="px-3 py-2 text-synchro-cyan font-bold whitespace-nowrap">
                    {log.id}
                  </td>
                  <td className="px-3 py-2 text-synchro-textDim whitespace-nowrap">
                    {log.timestamp}
                  </td>
                  <td className="px-3 py-2 font-medium text-synchro-textMain whitespace-nowrap">
                    {log.actor_entity}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-synchro-container text-synchro-textMuted border border-synchro-border">
                      {log.actor_category}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-synchro-cyan/90 whitespace-nowrap">
                    {log.event_type}
                  </td>
                  <td className="px-3 py-2 text-synchro-textMuted whitespace-nowrap">
                    {log.target_node}
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    <span
                      className="font-mono text-[10px] text-synchro-emerald bg-synchro-emerald/10 px-1.5 py-0.5 rounded border border-synchro-emerald/20"
                      title={log.sha256}
                    >
                      {shortHash}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
