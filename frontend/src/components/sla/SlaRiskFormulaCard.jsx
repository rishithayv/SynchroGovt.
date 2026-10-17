import React, { useState } from 'react';
import {
  HelpCircle,
  Clock,
  Users,
  Timer,
  ChevronDown,
  ChevronUp,
  Cpu,
  ShieldAlert,
} from 'lucide-react';

/**
 * SlaRiskFormulaCard: Transparent display of the deterministic SLA risk formula,
 * mathematical weights, input units, and clear labeling of non-ML heuristic rules.
 */
export default function SlaRiskFormulaCard({ modelInfo = {}, className = '' }) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <section
      className={`rounded-lg border border-synchro-border bg-synchro-container p-5 shadow-sm space-y-4 ${className}`}
      aria-label="Deterministic SLA Risk Engine Specifications"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-synchro-border gap-2">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-synchro-cyan" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-synchro-textMain">
              Deterministic SLA Risk Engine & Formula Transparency
            </h2>
            <p className="text-xs text-synchro-textMuted font-mono">
              Engine Spec: {modelInfo?.spec || 'Statutory-Heuristic-v2'} // Strictly Rule-Based Scoring
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-mono bg-synchro-card text-synchro-cyan border border-synchro-border">
            Deterministic Heuristic (0-100)
          </span>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-xs font-mono text-synchro-textMuted hover:text-synchro-textMain inline-flex items-center gap-1 p-1 rounded hover:bg-synchro-card transition-colors"
            aria-expanded={isExpanded}
            aria-label={isExpanded ? 'Collapse formula details' : 'Expand formula details'}
          >
            <span>{isExpanded ? 'Less Details' : 'Formula Breakdown'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Prominent Formula Code Display */}
      <div className="p-3.5 rounded bg-synchro-card border border-synchro-border/80 font-mono text-xs overflow-x-auto text-synchro-textMain">
        <div className="text-[11px] text-synchro-textDim mb-1 uppercase tracking-wider">
          Statutory Risk Evaluation Formula:
        </div>
        <div className="text-synchro-cyan font-bold whitespace-nowrap">
          RiskScore = clamp(0, 100, (T_stage / SLA_limit × 50) + (Queue_depth / Avg_capacity × 30) + (CitizenWaitDelta × 20))
        </div>
      </div>

      {/* 3 Contributing Factor Breakdown Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Factor 1: Stage Dwell Time */}
        <div className="p-3 rounded border border-synchro-border/60 bg-synchro-card space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="font-semibold text-synchro-textMain flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-synchro-cyan" />
              1. Stage Dwell Latency
            </span>
            <span className="font-bold text-synchro-cyan bg-synchro-cyan/10 px-1.5 py-0.5 rounded border border-synchro-cyan/20">
              50% Max
            </span>
          </div>
          <div className="text-[11px] font-mono text-synchro-textMuted">
            <span className="text-synchro-textDim">Metric: </span>
            <span>T_stage / SLA_limit</span>
          </div>
          <div className="text-[11px] font-sans text-synchro-textMuted leading-relaxed">
            Units: <strong className="text-synchro-textMain font-mono">Hours</strong>. Evaluates active dwell time in the current stage against its statutory regulatory ceiling.
          </div>
        </div>

        {/* Factor 2: Queue Pressure */}
        <div className="p-3 rounded border border-synchro-border/60 bg-synchro-card space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="font-semibold text-synchro-textMain flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-synchro-amber" />
              2. Desk Queue Pressure
            </span>
            <span className="font-bold text-synchro-amber bg-synchro-amber/10 px-1.5 py-0.5 rounded border border-synchro-amber/20">
              30% Max
            </span>
          </div>
          <div className="text-[11px] font-mono text-synchro-textMuted">
            <span className="text-synchro-textDim">Metric: </span>
            <span>Queue_depth / Avg_capacity</span>
          </div>
          <div className="text-[11px] font-sans text-synchro-textMuted leading-relaxed">
            Units: <strong className="text-synchro-textMain font-mono">Applications</strong>. Measures active desk backlog against baseline departmental throughput capacity.
          </div>
        </div>

        {/* Factor 3: Citizen Wait Delta */}
        <div className="p-3 rounded border border-synchro-border/60 bg-synchro-card space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="font-semibold text-synchro-textMain flex items-center gap-1.5">
              <Timer className="w-3.5 h-3.5 text-synchro-rose" />
              3. Citizen Wait Delta
            </span>
            <span className="font-bold text-synchro-rose bg-synchro-rose/10 px-1.5 py-0.5 rounded border border-synchro-rose/20">
              20% Max
            </span>
          </div>
          <div className="text-[11px] font-mono text-synchro-textMuted">
            <span className="text-synchro-textDim">Metric: </span>
            <span>CitizenWaitDelta</span>
          </div>
          <div className="text-[11px] font-sans text-synchro-textMuted leading-relaxed">
            Units: <strong className="text-synchro-textMain font-mono">Normalized Ratio</strong>. Dimensionless ratio of cumulative elapsed time exceeding citizen delivery expectations.
          </div>
        </div>
      </div>

      {/* Expanded Technical Explanation & Non-ML Transparency Note */}
      {isExpanded && (
        <div className="pt-3 border-t border-synchro-border/70 space-y-3">
          <div className="p-3.5 rounded bg-synchro-card/80 border border-synchro-border text-xs text-synchro-textMuted space-y-2">
            <div className="flex items-center gap-1.5 text-synchro-cyan font-mono font-bold">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Strict Rule-Based Explainability (Non-ML Disclosure)</span>
            </div>
            <p className="font-sans leading-relaxed">
              This score is a <strong>deterministic heuristic estimate</strong> calculated strictly from measured timestamps, desk queues, and statutory boundaries. It does not utilize opaque neural network weights, predictive training sets, or probabilistic assumptions. Identical operational inputs yield mathematically identical risk outputs with 100% auditable factor attribution.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1 font-mono text-[11px]">
              <div className="p-2 rounded bg-synchro-subtle border border-synchro-border">
                <span className="text-synchro-textDim block">SCORE 0 - 39</span>
                <span className="text-synchro-emerald font-semibold">NOMINAL</span>
              </div>
              <div className="p-2 rounded bg-synchro-subtle border border-synchro-border">
                <span className="text-synchro-textDim block">SCORE 40 - 64</span>
                <span className="text-synchro-cyan font-semibold">ELEVATED</span>
              </div>
              <div className="p-2 rounded bg-synchro-subtle border border-synchro-border">
                <span className="text-synchro-textDim block">SCORE 65 - 84</span>
                <span className="text-synchro-amber font-semibold">AT_RISK</span>
              </div>
              <div className="p-2 rounded bg-synchro-subtle border border-synchro-border">
                <span className="text-synchro-textDim block">SCORE 85 - 100</span>
                <span className="text-synchro-rose font-semibold">BREACHED</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
