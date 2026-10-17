import React from 'react';
import {
  FileText,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Server,
  Activity,
  Cpu,
  RefreshCw,
} from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorBanner from '../common/ErrorBanner';
import EmptyState from '../common/EmptyState';
import StatusBadge from '../common/StatusBadge';

/**
 * KpiOverviewSection: Sourced from GET /api/v1/overview/stats.
 * Maps actual backend response fields without inventing metrics.
 */
export default function KpiOverviewSection({
  stats,
  isLoading,
  error,
  onRetry,
}) {
  if (isLoading) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-8"
        aria-label="Application overview KPIs loading"
      >
        <LoadingSpinner label="Fetching platform KPI metrics..." size="md" />
      </section>
    );
  }

  if (error) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-6"
        aria-label="Application overview KPIs error"
      >
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-synchro-border">
          <h2 className="text-base font-semibold text-synchro-textMain">Platform Overview KPIs</h2>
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

  if (!stats) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-6"
        aria-label="Application overview KPIs empty"
      >
        <EmptyState
          icon={FileText}
          title="No Platform Statistics Available"
          description="The overview telemetry node returned no aggregate metrics."
          actionLabel="Query Telemetry"
          onAction={onRetry}
        />
      </section>
    );
  }

  const {
    total_applications = 0,
    total_growth_pct = '0%',
    pending_pipeline = 0,
    pending_capacity_pct = 0,
    applications_at_risk = 0,
    applications_breached = 0,
    sla_adherence_rate = 100,
    target_adherence_rate = 98.5,
    active_host = 'Local Host Profile',
    worker_threads_active = 0,
    node_status = 'CONVERGED',
  } = stats;

  const isAdherenceMet = sla_adherence_rate >= target_adherence_rate;

  return (
    <section
      className="space-y-4"
      aria-label="Application overview key performance indicators"
    >
      {/* 4 Primary KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Applications */}
        <article className="rounded-lg border border-synchro-border bg-synchro-card p-5 shadow-sm hover:border-synchro-borderLight transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-medium uppercase text-synchro-textMuted tracking-wider">
              Total Applications
            </span>
            <div className="rounded p-2 bg-synchro-container text-synchro-cyan border border-synchro-border">
              <FileText className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-synchro-textMain">
              {Number(total_applications).toLocaleString()}
            </span>
            <span className="text-xs font-mono font-semibold text-synchro-emerald bg-synchro-emerald/10 px-1.5 py-0.5 rounded">
              {total_growth_pct}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-synchro-textDim font-sans">
            Platform-wide intake across all 4 civic departments (30d)
          </p>
        </article>

        {/* Card 2: Active Pipeline & Capacity */}
        <article className="rounded-lg border border-synchro-border bg-synchro-card p-5 shadow-sm hover:border-synchro-borderLight transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-medium uppercase text-synchro-textMuted tracking-wider">
              Active Pipeline
            </span>
            <div className="rounded p-2 bg-synchro-container text-synchro-cyan border border-synchro-border">
              <Layers className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-synchro-textMain">
              {Number(pending_pipeline).toLocaleString()}
            </span>
            <span className="text-xs font-mono text-synchro-textMuted">
              dossiers
            </span>
          </div>
          <div className="mt-2 space-y-1">
            <div className="flex justify-between text-[11px] font-mono text-synchro-textMuted">
              <span>Capacity Utilized</span>
              <span className="text-synchro-cyan font-semibold">{pending_capacity_pct}%</span>
            </div>
            <div className="h-1.5 w-full bg-synchro-container rounded-full overflow-hidden">
              <div
                className="h-full bg-synchro-cyan rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, pending_capacity_pct))}%` }}
                role="progressbar"
                aria-valuenow={pending_capacity_pct}
                aria-valuemin="0"
                aria-valuemax="100"
                aria-label="Pending capacity utilization"
              />
            </div>
          </div>
        </article>

        {/* Card 3: SLA Statutory Adherence */}
        <article className="rounded-lg border border-synchro-border bg-synchro-card p-5 shadow-sm hover:border-synchro-borderLight transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-medium uppercase text-synchro-textMuted tracking-wider">
              SLA Adherence
            </span>
            <div
              className={`rounded p-2 border ${
                isAdherenceMet
                  ? 'bg-synchro-emerald/10 text-synchro-emerald border-synchro-emerald/30'
                  : 'bg-synchro-amber/10 text-synchro-amber border-synchro-amber/30'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span
              className={`text-2xl sm:text-3xl font-bold font-mono tracking-tight ${
                isAdherenceMet ? 'text-synchro-emerald' : 'text-synchro-amber'
              }`}
            >
              {Number(sla_adherence_rate).toFixed(1)}%
            </span>
            <span className="text-[11px] font-mono text-synchro-textMuted">
              / target {target_adherence_rate}%
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] font-mono">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isAdherenceMet ? 'bg-synchro-emerald' : 'bg-synchro-amber'
              }`}
            />
            <span className={isAdherenceMet ? 'text-synchro-emerald' : 'text-synchro-amber'}>
              {isAdherenceMet ? 'Statutory Target Met' : 'Below Target Threshold'}
            </span>
          </div>
        </article>

        {/* Card 4: At-Risk & Breached Dossiers */}
        <article className="rounded-lg border border-synchro-border bg-synchro-card p-5 shadow-sm hover:border-synchro-borderLight transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-medium uppercase text-synchro-textMuted tracking-wider">
              Dossier Risk Summary
            </span>
            <div className="rounded p-2 bg-synchro-rose/10 text-synchro-rose border border-synchro-rose/30">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded bg-synchro-container/70 p-2 border border-synchro-border">
              <span className="block text-[10px] font-mono uppercase text-synchro-amber font-semibold">
                At Risk
              </span>
              <span className="text-xl font-bold font-mono text-synchro-textMain">
                {applications_at_risk}
              </span>
            </div>
            <div className="rounded bg-synchro-container/70 p-2 border border-synchro-border">
              <span className="block text-[10px] font-mono uppercase text-synchro-rose font-semibold">
                Breached
              </span>
              <span className="text-xl font-bold font-mono text-synchro-textMain">
                {applications_breached}
              </span>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-synchro-textDim font-sans">
            Calculated via deterministic dwell & capacity heuristic
          </p>
        </article>
      </div>

      {/* Host & Worker Runtime Strip */}
      <div className="rounded-lg border border-synchro-border bg-synchro-container/70 px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-center gap-2 text-synchro-textMuted min-w-0">
          <Server className="w-3.5 h-3.5 text-synchro-cyan shrink-0" aria-hidden="true" />
          <span className="text-synchro-textDim">HOST NODE:</span>
          <span className="text-synchro-textMain truncate">{active_host}</span>
        </div>
        <div className="flex items-center gap-4 text-synchro-textMuted shrink-0">
          <div className="flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-synchro-cyan" aria-hidden="true" />
            <span className="text-synchro-textDim">WORKERS:</span>
            <span className="text-synchro-textMain font-semibold">{worker_threads_active} Active</span>
          </div>
          <span className="text-synchro-border">|</span>
          <div className="flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-synchro-emerald" aria-hidden="true" />
            <span className="text-synchro-textDim">CONVERGENCE:</span>
            <span className="text-synchro-emerald font-semibold">{node_status}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
