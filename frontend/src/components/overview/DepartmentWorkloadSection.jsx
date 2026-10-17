import React from 'react';
import { Building2, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorBanner from '../common/ErrorBanner';
import EmptyState from '../common/EmptyState';
import StatusBadge from '../common/StatusBadge';

/**
 * DepartmentWorkloadSection: Sourced from GET /api/v1/overview/department-workload.
 * Maps department workload, statutory capacity limits, and bottleneck stages.
 */
export default function DepartmentWorkloadSection({
  departments = [],
  isLoading,
  error,
  onRetry,
}) {
  if (isLoading) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-8"
        aria-label="Department workload loading"
      >
        <LoadingSpinner label="Auditing department queue workloads..." size="md" />
      </section>
    );
  }

  if (error) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-6"
        aria-label="Department workload error"
      >
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-synchro-border">
          <h2 className="text-base font-semibold text-synchro-textMain">Department Workload & Capacity</h2>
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

  if (!departments || departments.length === 0) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-6"
        aria-label="Department workload empty"
      >
        <EmptyState
          icon={Building2}
          title="No Department Workload Records"
          description="No civic departments are currently registered in this operations node."
          actionLabel="Query Workloads"
          onAction={onRetry}
        />
      </section>
    );
  }

  return (
    <section
      className="rounded-lg border border-synchro-border bg-synchro-container p-5 shadow-sm space-y-4"
      aria-label="Department workload and capacity"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-synchro-border gap-2">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-synchro-cyan" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-synchro-textMain">
              Department Workload & Processing Capacity
            </h2>
            <p className="text-xs text-synchro-textMuted font-mono">
              Live capacity limits and bottleneck stages across civic administration nodes
            </p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="self-start sm:self-center inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded bg-synchro-card text-synchro-cyan border border-synchro-border hover:bg-synchro-elevated transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        )}
      </div>

      {/* Department Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {departments.map((dept) => {
          const {
            department_id,
            name,
            active_dossiers = 0,
            capacity_limit = 0,
            utilization_pct = 0,
            status = 'nominal',
            slowest_stage = 'DOCUMENT_SCRUTINY',
          } = dept;

          // Utilization bar color and badge status
          let barColor = 'bg-synchro-emerald';
          let textColor = 'text-synchro-emerald';
          if (utilization_pct >= 85) {
            barColor = 'bg-synchro-rose';
            textColor = 'text-synchro-rose';
          } else if (utilization_pct >= 70) {
            barColor = 'bg-synchro-amber';
            textColor = 'text-synchro-amber';
          }

          return (
            <article
              key={department_id}
              className="rounded-lg border border-synchro-border bg-synchro-card p-4 flex flex-col justify-between shadow-sm hover:border-synchro-borderLight transition-colors"
            >
              <div>
                {/* Header: Dept ID and Status */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-synchro-border/60">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-synchro-container text-synchro-cyan border border-synchro-border">
                      {department_id}
                    </span>
                    <h3 className="font-semibold text-xs text-synchro-textMain truncate" title={name}>
                      {name}
                    </h3>
                  </div>
                  <StatusBadge status={status} label={status} />
                </div>

                {/* Metrics */}
                <div className="mt-3 space-y-2 font-mono">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-synchro-textMuted">Active Dossiers:</span>
                    <span className="font-bold text-synchro-textMain">
                      {active_dossiers.toLocaleString()}{' '}
                      <span className="text-[11px] font-normal text-synchro-textDim">
                        / {capacity_limit.toLocaleString()}
                      </span>
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-synchro-textDim">Capacity Load</span>
                      <span className={`font-bold ${textColor}`}>{utilization_pct}%</span>
                    </div>
                    <div className="h-2 w-full bg-synchro-container rounded-full overflow-hidden">
                      <div
                        className={`h-full ${barColor} rounded-full transition-all duration-300`}
                        style={{ width: `${Math.min(100, Math.max(0, utilization_pct))}%` }}
                        role="progressbar"
                        aria-valuenow={utilization_pct}
                        aria-valuemin="0"
                        aria-valuemax="100"
                        aria-label={`${name} capacity load`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottleneck Footer */}
              <div className="mt-4 pt-2.5 border-t border-synchro-border/60 flex items-center gap-1.5 text-[11px] font-mono text-synchro-textMuted">
                <Clock className="w-3.5 h-3.5 text-synchro-amber shrink-0" aria-hidden="true" />
                <span className="text-synchro-textDim shrink-0">Slowest:</span>
                <span className="truncate text-synchro-textMain font-medium" title={slowest_stage}>
                  {slowest_stage}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
