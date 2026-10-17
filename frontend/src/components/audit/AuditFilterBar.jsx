import React from 'react';
import { Search, Filter, X, RotateCcw } from 'lucide-react';
import Button from '../common/Button';

/**
 * AuditFilterBar: Search, category filtering, event type filtering, and status filtering
 * that connects directly to GET /api/v1/audit/logs query parameters.
 */
export default function AuditFilterBar({
  search = '',
  onSearchChange,
  category = 'ALL',
  onCategoryChange,
  eventType = '',
  onEventTypeChange,
  status = '',
  onStatusChange,
  onResetFilters,
  isFiltered = false,
}) {
  const eventTypes = [
    { value: '', label: 'All Event Types' },
    { value: 'AUTO_RECOVERY_TRIGGERED', label: 'AUTO_RECOVERY_TRIGGERED' },
    { value: 'SYNTHETIC_INTAKE_SUBMITTED', label: 'SYNTHETIC_INTAKE_SUBMITTED' },
    { value: 'STAGE_TRANSITION', label: 'STAGE_TRANSITION' },
    { value: 'SLA_RISK_EVALUATION', label: 'SLA_RISK_EVALUATION' },
    { value: 'EXPEDITE_PRIORITY_APPLIED', label: 'EXPEDITE_PRIORITY_APPLIED' },
    { value: 'HEALTH_HEURISTIC_CHECK', label: 'HEALTH_HEURISTIC_CHECK' },
  ];

  const statuses = [
    { value: '', label: 'All Statuses' },
    { value: 'SUCCESS', label: 'SUCCESS' },
    { value: 'TRIGGERED', label: 'TRIGGERED' },
    { value: 'WARNING', label: 'WARNING' },
  ];

  return (
    <div className="p-4 rounded-lg bg-synchro-card border border-synchro-border shadow-sm mb-4">
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-synchro-textDim absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by Event ID (EVT-...), Actor Entity, Target Ref (SG-2025-...), or payload..."
            className="w-full pl-9 pr-8 py-2 rounded bg-synchro-elevated border border-synchro-border text-xs font-mono text-synchro-textMain placeholder:text-synchro-textDim focus:outline-none focus:border-synchro-cyan/80 focus:ring-1 focus:ring-synchro-cyan/40"
            aria-label="Search audit events"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-synchro-textDim hover:text-synchro-textMain"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dropdown Filters */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          {/* Category Filter */}
          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="px-3 py-2 rounded bg-synchro-elevated border border-synchro-border text-xs font-mono text-synchro-textMain focus:outline-none focus:border-synchro-cyan"
            aria-label="Filter by Actor Category"
          >
            <option value="ALL">All Categories</option>
            <option value="SERVICE">SERVICE</option>
            <option value="OFFICER">OFFICER</option>
            <option value="CITIZEN">CITIZEN</option>
          </select>

          {/* Event Type Filter */}
          <select
            value={eventType}
            onChange={(e) => onEventTypeChange(e.target.value)}
            className="px-3 py-2 rounded bg-synchro-elevated border border-synchro-border text-xs font-mono text-synchro-textMain focus:outline-none focus:border-synchro-cyan max-w-[200px]"
            aria-label="Filter by Event Type"
          >
            {eventTypes.map((et) => (
              <option key={et.value} value={et.value}>
                {et.label}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="px-3 py-2 rounded bg-synchro-elevated border border-synchro-border text-xs font-mono text-synchro-textMain focus:outline-none focus:border-synchro-cyan"
            aria-label="Filter by Result Status"
          >
            {statuses.map((st) => (
              <option key={st.value} value={st.value}>
                {st.label}
              </option>
            ))}
          </select>

          {/* Reset Filters Button */}
          {isFiltered && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              icon={RotateCcw}
              aria-label="Reset all filters"
            >
              Reset
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
