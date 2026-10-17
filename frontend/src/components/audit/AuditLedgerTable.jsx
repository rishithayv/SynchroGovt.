import React from 'react';
import { ChevronLeft, ChevronRight, Eye, Hash, ShieldCheck, ShieldAlert } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';

/**
 * AuditLedgerTable: Renders paginated, filterable audit ledger entries with
 * immutable cryptographic SHA-256 seal indicators and full detail inspection.
 */
export default function AuditLedgerTable({
  items = [],
  page = 1,
  limit = 10,
  totalRecords = 0,
  onPageChange,
  onSelectEvent,
}) {
  const totalPages = Math.max(1, Math.ceil(totalRecords / limit));
  const startIdx = totalRecords > 0 ? (page - 1) * limit + 1 : 0;
  const endIdx = Math.min(page * limit, totalRecords);

  const getActorBadgeColor = (cat) => {
    switch (cat?.toUpperCase()) {
      case 'SERVICE':
        return 'border-synchro-cyan/40 bg-synchro-cyan/10 text-synchro-cyan';
      case 'OFFICER':
        return 'border-[#b388ff]/40 bg-[#b388ff]/10 text-[#b388ff]';
      case 'CITIZEN':
        return 'border-[#4fc3f7]/40 bg-[#4fc3f7]/10 text-[#4fc3f7]';
      default:
        return 'border-synchro-border bg-synchro-card text-synchro-textMuted';
    }
  };

  return (
    <div className="rounded-lg bg-synchro-card border border-synchro-border shadow-sm overflow-hidden mb-6">
      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left font-mono text-xs">
          <thead>
            <tr className="bg-synchro-elevated border-b border-synchro-border text-synchro-textDim uppercase tracking-wider text-[11px]">
              <th className="py-3 px-4">Event ID</th>
              <th className="py-3 px-4">Timestamp (UTC)</th>
              <th className="py-3 px-4">Actor Entity</th>
              <th className="py-3 px-4">Event Type</th>
              <th className="py-3 px-4">Target Ref</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">SHA-256 Seal</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-synchro-border/40 text-synchro-textMain">
            {items.map((event) => (
              <tr
                key={event.id}
                className="hover:bg-synchro-elevated/60 transition-colors group"
              >
                {/* Event ID */}
                <td className="py-3 px-4 font-bold text-synchro-cyan whitespace-nowrap">
                  {event.id}
                </td>

                {/* Timestamp */}
                <td className="py-3 px-4 text-synchro-textMuted whitespace-nowrap">
                  {event.timestamp}
                </td>

                {/* Actor */}
                <td className="py-3 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono uppercase border ${getActorBadgeColor(event.actor_category)}`}>
                      {event.actor_category}
                    </span>
                    <span className="truncate max-w-[140px] text-synchro-textMain" title={event.actor_entity}>
                      {event.actor_entity}
                    </span>
                  </div>
                </td>

                {/* Event Type */}
                <td className="py-3 px-4 whitespace-nowrap text-synchro-textMain">
                  <span className="px-1.5 py-0.5 rounded bg-synchro-container text-synchro-textMain border border-synchro-border/60 text-[11px]">
                    {event.event_type}
                  </span>
                </td>

                {/* Target Ref */}
                <td className="py-3 px-4 whitespace-nowrap text-synchro-textMuted font-mono">
                  {event.target_node || 'N/A'}
                </td>

                {/* Status */}
                <td className="py-3 px-4 whitespace-nowrap">
                  <StatusBadge status={event.status} />
                </td>

                {/* SHA-256 Seal */}
                <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-synchro-textDim" title={event.sha256}>
                  <div className="flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5 text-synchro-cyan/70 shrink-0" aria-hidden="true" />
                    <span className="text-synchro-cyan/90 font-mono">
                      {event.sha256 ? `${event.sha256.substring(0, 10)}...` : 'NONE'}
                    </span>
                  </div>
                </td>

                {/* Inspect Action */}
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onSelectEvent(event)}
                    icon={Eye}
                    aria-label={`Inspect event ${event.id}`}
                  >
                    Inspect
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="p-4 border-t border-synchro-border bg-synchro-container/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono">
        <div className="text-synchro-textMuted">
          Showing <span className="font-bold text-synchro-textMain">{startIdx}</span> to{' '}
          <span className="font-bold text-synchro-textMain">{endIdx}</span> of{' '}
          <span className="font-bold text-synchro-textMain">{totalRecords.toLocaleString()}</span> entries
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            icon={ChevronLeft}
            aria-label="Previous page"
          >
            Previous
          </Button>
          <span className="px-3 py-1 text-synchro-textDim">
            Page <span className="font-bold text-synchro-textMain">{page}</span> of{' '}
            <span className="font-bold text-synchro-textMain">{totalPages}</span>
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            icon={ChevronRight}
            aria-label="Next page"
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
