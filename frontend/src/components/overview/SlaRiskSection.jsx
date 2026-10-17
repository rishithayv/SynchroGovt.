import React from 'react';
import {
  Timer,
  AlertOctagon,
  ArrowRight,
  Sparkles,
  Zap,
  RefreshCw,
  CheckCircle,
} from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorBanner from '../common/ErrorBanner';
import EmptyState from '../common/EmptyState';
import StatusBadge from '../common/StatusBadge';

/**
 * SlaRiskSection: Sourced from GET /api/v1/sla/intelligence.
 * Visualizes statutory stage dwell latencies and explainable SLA risk dossiers.
 */
export default function SlaRiskSection({
  slaData,
  isLoading,
  error,
  onRetry,
}) {
  if (isLoading) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-8"
        aria-label="SLA intelligence loading"
      >
        <LoadingSpinner label="Evaluating stage dwell heuristics and risk dossiers..." size="md" />
      </section>
    );
  }

  if (error) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-6"
        aria-label="SLA intelligence error"
      >
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-synchro-border">
          <h2 className="text-base font-semibold text-synchro-textMain">SLA Risk Intelligence</h2>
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

  const pipeline = slaData?.pipeline_dwell_latency || [];
  const explainableDossiers = slaData?.explainable_dossiers || [];
  const modelInfo = slaData?.model_info || {};

  if (!slaData || (pipeline.length === 0 && explainableDossiers.length === 0)) {
    return (
      <section
        className="rounded-lg border border-synchro-border bg-synchro-container p-6"
        aria-label="SLA intelligence empty"
      >
        <EmptyState
          icon={Timer}
          title="No SLA Intelligence Data"
          description="Deterministic SLA engine returned zero stage dwell records."
          actionLabel="Recalculate SLA"
          onAction={onRetry}
        />
      </section>
    );
  }

  return (
    <section
      className="rounded-lg border border-synchro-border bg-synchro-container p-5 shadow-sm space-y-6"
      aria-label="SLA risk intelligence and bottleneck analytics"
    >
      {/* Header with Algorithm Specs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-synchro-border gap-2">
        <div className="flex items-center gap-2">
          <Timer className="w-5 h-5 text-synchro-cyan" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-synchro-textMain">
              SLA Risk Intelligence & Bottlenecks
            </h2>
            <p className="text-xs text-synchro-textMuted font-mono">
              Deterministic scoring formula: dwell duration, queue depth, and citizen wait delta
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-synchro-card text-synchro-emerald border border-synchro-emerald/30">
            <Sparkles className="w-3 h-3" />
            {modelInfo.spec || 'Deterministic Engine'}
          </span>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sub-Panel 1: Pipeline Dwell Latencies (6 Cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-synchro-textMuted">
              Statutory Stage Dwell Latencies
            </h3>
            <span className="text-[11px] font-mono text-synchro-textDim">Actual vs Cap (Hours)</span>
          </div>

          <div className="space-y-2.5">
            {pipeline.map((item) => {
              const { stage, actual_hours = 0, cap_hours = 1, status = 'NOMINAL' } = item;
              const ratio = cap_hours > 0 ? (actual_hours / cap_hours) * 100 : 0;
              const isChokepoint = status === 'CRITICAL_CHOKEPOINT' || ratio > 100;
              const isLag = status === 'SLIGHT_LAG' || (ratio >= 80 && !isChokepoint);

              let barColor = 'bg-synchro-emerald';
              if (isChokepoint) barColor = 'bg-synchro-rose';
              else if (isLag) barColor = 'bg-synchro-amber';

              return (
                <div
                  key={stage}
                  className="p-3 rounded-lg border border-synchro-border bg-synchro-card space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-semibold text-synchro-textMain">{stage}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-synchro-textMuted">
                        <strong className="text-synchro-textMain">{actual_hours.toFixed(1)}h</strong> / {cap_hours.toFixed(1)}h cap
                      </span>
                      <StatusBadge status={status} label={status.replace(/_/g, ' ')} />
                    </div>
                  </div>

                  {/* Latency Comparison Bar */}
                  <div className="h-1.5 w-full bg-synchro-container rounded-full overflow-hidden">
                    <div
                      className={`h-full ${barColor} rounded-full transition-all duration-300`}
                      style={{ width: `${Math.min(100, Math.max(5, ratio))}%` }}
                      role="progressbar"
                      aria-valuenow={actual_hours}
                      aria-valuemin="0"
                      aria-valuemax={cap_hours}
                      aria-label={`${stage} latency ratio`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sub-Panel 2: Top At-Risk Explainable Dossiers (7 Cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-synchro-textMuted">
              Top At-Risk Explainable Dossiers
            </h3>
            <span className="text-[11px] font-mono text-synchro-textDim">Priority Re-ranking Queue</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {explainableDossiers.slice(0, 4).map((dossier) => {
              const {
                dossier_id,
                risk_score = 0,
                severity = 'AT_RISK',
                overdue_margin = '',
                service_name = '',
                factors = [],
                recommended_action = '',
                action_type = 'EXPEDITE',
              } = dossier;

              const isBreached = severity === 'BREACHED' || risk_score >= 85;

              return (
                <div
                  key={dossier_id}
                  className="rounded-lg border border-synchro-border bg-synchro-card p-3.5 flex flex-col justify-between shadow-sm hover:border-synchro-borderLight transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-1 pb-2 border-b border-synchro-border/60">
                      <div>
                        <span className="font-mono font-bold text-xs text-synchro-cyan">
                          {dossier_id}
                        </span>
                        <div className="text-[11px] font-sans text-synchro-textMuted truncate" title={service_name}>
                          {service_name}
                        </div>
                      </div>

                      <div className="text-right">
                        <span
                          className={`inline-block font-mono font-bold text-sm px-2 py-0.5 rounded ${
                            isBreached
                              ? 'bg-synchro-rose/15 text-synchro-rose border border-synchro-rose/30'
                              : 'bg-synchro-amber/15 text-synchro-amber border border-synchro-amber/30'
                          }`}
                        >
                          {risk_score}/100
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] font-mono flex items-center justify-between text-synchro-textMuted">
                      <span>Status:</span>
                      <StatusBadge status={severity} label={severity} />
                    </div>

                    {overdue_margin && (
                      <div className="text-[10px] font-mono text-synchro-rose bg-synchro-rose/10 px-2 py-0.5 rounded border border-synchro-rose/20">
                        {overdue_margin}
                      </div>
                    )}

                    {/* Contributing Factors */}
                    {factors.length > 0 && (
                      <div className="pt-1 space-y-1">
                        <span className="text-[10px] font-mono text-synchro-textDim block">
                          CONTRIBUTING FACTORS:
                        </span>
                        <div className="space-y-0.5">
                          {factors.slice(0, 2).map((f, idx) => (
                            <div
                              key={idx}
                              className="text-[10px] font-mono text-synchro-textMuted flex justify-between"
                            >
                              <span className="truncate pr-1">• {f.factor}</span>
                              <span className="text-synchro-amber font-semibold shrink-0">
                                +{Number(f.penalty).toFixed(0)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Recommendation action box */}
                  <div className="mt-3 pt-2 border-t border-synchro-border/60 text-[10px] font-mono">
                    <div className="flex items-center gap-1 text-synchro-cyan font-semibold mb-0.5">
                      <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{action_type}</span>
                    </div>
                    <p className="text-synchro-textMuted font-sans line-clamp-1" title={recommended_action}>
                      {recommended_action}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
