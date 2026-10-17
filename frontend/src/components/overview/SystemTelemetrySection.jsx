import React from 'react';
import {
  Activity,
  Server,
  Database,
  Cpu,
  Brain,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorBanner from '../common/ErrorBanner';
import EmptyState from '../common/EmptyState';
import StatusBadge from '../common/StatusBadge';

/**
 * SystemTelemetrySection: Sourced from GET /api/v1/health/telemetry.
 * Maps runtime micro-services, node availability, and self-healing incident records.
 */
export default function SystemTelemetrySection({
  telemetry,
  isLoading,
  error,
  onRetry,
}) {
  if (isLoading) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-8"
        aria-label="System telemetry loading"
      >
        <LoadingSpinner label="Polling node telemetry and subsystem health..." size="md" />
      </section>
    );
  }

  if (error) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-6"
        aria-label="System telemetry error"
      >
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-synchro-border">
          <h2 className="text-base font-semibold text-synchro-textMain">System Telemetry & Incidents</h2>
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

  if (!telemetry) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-6"
        aria-label="System telemetry empty"
      >
        <EmptyState
          icon={Activity}
          title="No Node Telemetry Available"
          description="Local health telemetry node is currently offline or unreachable."
          actionLabel="Probe Node"
          onAction={onRetry}
        />
      </section>
    );
  }

  const {
    node_id = 'NODE-01',
    overall_availability = 100,
    sla_target = 99.9,
    active_host_threads = 16,
    container_overhead_rss_mb = 0,
    thermals = 'NOMINAL',
    services = {},
    recent_incidents = [],
  } = telemetry;

  const serviceKeys = Object.keys(services);

  return (
    <section
      className="rounded-lg border border-synchro-border bg-synchro-container p-5 shadow-sm space-y-5"
      aria-label="System telemetry and incident summary"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-synchro-border gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-synchro-cyan" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-synchro-textMain">
              System Telemetry & Self-Healing Incidents
            </h2>
            <p className="text-xs text-synchro-textMuted font-mono">
              Hardware profile: {node_id} // Availability: {overall_availability}% (Target: {sla_target}%)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono bg-synchro-card text-synchro-emerald border border-synchro-emerald/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Thermals: {thermals}</span>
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

      {/* Subsystem Micro-Services Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {serviceKeys.map((key) => {
          const s = services[key];
          if (!s) return null;

          return (
            <div
              key={key}
              className="rounded-lg border border-synchro-border bg-synchro-card p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-synchro-cyan uppercase">
                  {key}
                </span>
                <StatusBadge status={s.status} label={s.status} />
              </div>

              <div className="text-xs font-medium text-synchro-textMain">{s.name}</div>

              <div className="pt-1 text-[11px] font-mono text-synchro-textMuted space-y-0.5">
                {s.p95_latency_ms !== undefined && s.p95_latency_ms !== null && (
                  <div className="flex justify-between">
                    <span>p95 Latency:</span>
                    <span className="text-synchro-textMain font-semibold">{s.p95_latency_ms}ms</span>
                  </div>
                )}
                {s.read_latency_ms !== undefined && s.read_latency_ms !== null && (
                  <div className="flex justify-between">
                    <span>Read Latency:</span>
                    <span className="text-synchro-textMain font-semibold">{s.read_latency_ms}ms</span>
                  </div>
                )}
                {s.active_pods !== undefined && s.active_pods !== null && (
                  <div className="flex justify-between">
                    <span>Active Pods:</span>
                    <span className="text-synchro-textMain font-semibold">{s.active_pods}</span>
                  </div>
                )}
                {s.evals_per_sec !== undefined && s.evals_per_sec !== null && (
                  <div className="flex justify-between">
                    <span>Evals/Sec:</span>
                    <span className="text-synchro-textMain font-semibold">{s.evals_per_sec}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Incidents Table / List */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-synchro-textMuted">
            Automated Self-Healing Resolutions
          </h3>
          <span className="text-[11px] font-mono text-synchro-textDim">Last 6 Operational Incidents</span>
        </div>

        {recent_incidents.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="Zero Incidents Detected"
            description="All nodes converged with 100% nominal self-healing stability."
            className="p-4"
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-synchro-border bg-synchro-card">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-synchro-subtle border-b border-synchro-border text-synchro-textDim uppercase text-[10px]">
                <tr>
                  <th scope="col" className="px-3 py-2">Incident ID</th>
                  <th scope="col" className="px-3 py-2">Time</th>
                  <th scope="col" className="px-3 py-2">Severity</th>
                  <th scope="col" className="px-3 py-2">Detected Anomaly</th>
                  <th scope="col" className="px-3 py-2">Remedy & Recovery Action</th>
                  <th scope="col" className="px-3 py-2 text-right">MTTR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-synchro-border/50 text-synchro-textMain">
                {recent_incidents.slice(0, 5).map((inc) => (
                  <tr key={inc.incident_id} className="hover:bg-synchro-elevated/40 transition-colors">
                    <td className="px-3 py-2 text-synchro-cyan font-bold whitespace-nowrap">
                      {inc.incident_id}
                    </td>
                    <td className="px-3 py-2 text-synchro-textDim whitespace-nowrap">
                      {inc.timestamp}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <StatusBadge status={inc.severity} label={inc.severity} />
                    </td>
                    <td className="px-3 py-2 font-sans text-synchro-textMain max-w-xs truncate" title={inc.detected_anomaly}>
                      {inc.detected_anomaly}
                    </td>
                    <td className="px-3 py-2 text-synchro-emerald max-w-sm truncate" title={inc.remedy}>
                      {inc.remedy}
                    </td>
                    <td className="px-3 py-2 text-right text-synchro-textMuted font-bold whitespace-nowrap">
                      {inc.mttr}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
