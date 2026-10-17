import React from 'react';
import {
  FileText,
  AlertTriangle,
  Zap,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
  ExternalLink,
  X,
  Clock,
  Layers,
} from 'lucide-react';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';

/**
 * ExplainableDossierDetail: Dedicated deep-dive panel for a selected at-risk application,
 * detailing individual factor penalty weights, SLA overdue delta, and prescriptive action.
 */
export default function ExplainableDossierDetail({
  dossier,
  onOpenDossier,
  onClearSelection,
  className = '',
}) {
  if (!dossier) {
    return (
      <div
        className={`p-6 rounded-lg border border-dashed border-synchro-border bg-synchro-card text-center text-synchro-textMuted ${className}`}
        aria-label="No dossier selected"
      >
        <FileText className="w-8 h-8 mx-auto text-synchro-textDim mb-2" />
        <h3 className="text-sm font-semibold text-synchro-textMain">No Dossier Selected for Inspection</h3>
        <p className="text-xs font-mono mt-1 text-synchro-textDim max-w-sm mx-auto">
          Select an at-risk application from the cards above or registry table below to inspect its deterministic factor breakdown.
        </p>
      </div>
    );
  }

  const {
    dossier_id,
    risk_score = 0,
    severity = 'AT_RISK',
    overdue_margin = '',
    service_name = 'Government Service',
    factors = [],
    recommended_action = '',
    action_type = 'MONITOR',
  } = dossier;

  const isBreached = severity === 'BREACHED' || risk_score >= 85;
  const isAtRisk = severity === 'AT_RISK' || (risk_score >= 65 && !isBreached);

  // Score color styles
  let scoreBadgeColor = 'bg-synchro-cyan/15 text-synchro-cyan border-synchro-cyan/30';
  let scoreBarColor = 'bg-synchro-cyan';
  if (isBreached) {
    scoreBadgeColor = 'bg-synchro-rose/15 text-synchro-rose border-synchro-rose/30';
    scoreBarColor = 'bg-synchro-rose';
  } else if (isAtRisk) {
    scoreBadgeColor = 'bg-synchro-amber/15 text-synchro-amber border-synchro-amber/30';
    scoreBarColor = 'bg-synchro-amber';
  }

  return (
    <div
      className={`rounded-lg border border-synchro-cyan/30 bg-synchro-container p-5 shadow-sm space-y-5 ${className}`}
      aria-label={`Detailed risk explanation for ${dossier_id}`}
    >
      {/* Panel Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-synchro-border gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="p-2 rounded bg-synchro-card text-synchro-cyan border border-synchro-border shrink-0">
            <FileText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-base font-bold text-synchro-textMain">
                {dossier_id}
              </span>
              <StatusBadge status={severity} label={severity} />
              {overdue_margin && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-synchro-rose/10 text-synchro-rose border border-synchro-rose/20">
                  {overdue_margin}
                </span>
              )}
            </div>
            <p className="text-xs text-synchro-textMuted font-sans mt-0.5">
              {service_name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenDossier && (
            <Button
              variant="primary"
              size="sm"
              icon={ExternalLink}
              onClick={() => onOpenDossier(dossier_id)}
              aria-label={`Open complete dossier for ${dossier_id}`}
            >
              Open Dossier Details
            </Button>
          )}
          {onClearSelection && (
            <button
              type="button"
              onClick={onClearSelection}
              className="p-1.5 rounded text-synchro-textDim hover:text-synchro-textMain hover:bg-synchro-card"
              aria-label="Clear dossier selection"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Score Overview & Prescriptive Recommendation Banner */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Risk Score Gauge (4 Cols) */}
        <div className="md:col-span-4 p-4 rounded-lg bg-synchro-card border border-synchro-border flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase text-synchro-textDim tracking-wider">
              Deterministic Risk Score
            </span>
            <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold border ${scoreBadgeColor}`}>
              {risk_score}/100
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="h-2.5 w-full bg-synchro-container rounded-full overflow-hidden">
              <div
                className={`h-full ${scoreBarColor} rounded-full transition-all duration-500`}
                style={{ width: `${Math.min(100, Math.max(5, risk_score))}%` }}
                role="progressbar"
                aria-valuenow={risk_score}
                aria-valuemin="0"
                aria-valuemax="100"
                aria-label={`Risk score ${risk_score} out of 100`}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-synchro-textDim">
              <span>0 (Nominal)</span>
              <span>65 (At Risk)</span>
              <span>85 (Breached)</span>
            </div>
          </div>

          <p className="text-[11px] font-sans text-synchro-textMuted leading-relaxed">
            Calculated deterministically via stage dwell ratio (50%), desk queue depth (30%), and citizen wait delta (20%).
          </p>
        </div>

        {/* Recommended Action (8 Cols) */}
        <div className="md:col-span-8 p-4 rounded-lg bg-synchro-card border border-synchro-border flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase text-synchro-textDim tracking-wider flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-synchro-cyan" />
              Prescribed Operational Action
            </span>
            <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-synchro-container text-synchro-cyan border border-synchro-cyan/30">
              {action_type}
            </span>
          </div>

          <div className="p-3 rounded bg-synchro-container border border-synchro-border/70 text-sm font-sans text-synchro-textMain">
            {recommended_action || 'Monitor standard statutory queue progression.'}
          </div>

          <div className="text-[11px] font-mono text-synchro-textDim flex items-center justify-between">
            <span>Remediation Strategy: Grounded in desk capacity thresholds</span>
            <span className="text-synchro-emerald">Action Validated</span>
          </div>
        </div>
      </div>

      {/* Factor Penalties Attribution */}
      <div className="space-y-3">
        <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-synchro-textMuted flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-synchro-cyan" />
          Factor Attributions & Score Contributions ({factors.length})
        </h4>

        <div className="space-y-2">
          {factors.map((item, idx) => {
            const penalty = Number(item.penalty) || 0;
            return (
              <div
                key={idx}
                className="p-3 rounded-lg border border-synchro-border bg-synchro-card flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-synchro-cyan" />
                    <span className="text-xs font-mono font-medium text-synchro-textMain">
                      {item.factor}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <span className="text-xs font-mono text-synchro-textDim">Contribution:</span>
                  <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-synchro-container text-synchro-amber border border-synchro-amber/30">
                    +{penalty.toFixed(1)} pts
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
