import React from 'react';
import {
  ShieldAlert,
  Clock,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Activity,
  Layers,
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import EmptyState from '../common/EmptyState';

/**
 * IncidentTelemetryLog: Audit-backed incident resolution log from GET /api/v1/health/telemetry.
 * Displays anomalies, autonomous remedies, and verified MTTR metrics.
 */
export default function IncidentTelemetryLog({
  incidents = [],
  className = '',
}) {
  return (
    <div
      className={`rounded-lg border border-synchro-border bg-synchro-container p-5 shadow-sm space-y-4 ${className}`}
      aria-label="Incident Telemetry and Autonomous Remedies"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-synchro-border gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-synchro-cyan" />
          <h3 className="text-sm font-semibold text-synchro-textMain">
            Incident Telemetry & Autonomous Remedies ({incidents.length})
          </h3>
        </div>
        <span className="text-[11px] font-mono text-synchro-textDim">
          Verified MTTR Resolution Feed
        </span>
      </div>

      {incidents.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Zero Unresolved Incidents"
          description="Operational telemetry node indicates 100% nominal system performance."
        />
      ) : (
        <div className="space-y-3">
          {incidents.map((incident) => {
            const isSynthetic = incident.incident_id?.includes('SIM');
            const isCritical = incident.severity === 'CRITICAL' || incident.severity === 'HIGH';

            return (
              <div
                key={incident.incident_id}
                className="p-4 rounded-lg bg-synchro-card border border-synchro-border hover:border-synchro-borderLight transition-colors space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-synchro-cyan">
                      {incident.incident_id}
                    </span>
                    <StatusBadge status={incident.severity} label={incident.severity} />
                    <span className="text-synchro-textDim">
                      {incident.timestamp}
                    </span>
                    {isSynthetic && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-synchro-rose/10 text-synchro-rose border border-synchro-rose/30">
                        Synthetic Injection
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-synchro-textDim">MTTR:</span>
                    <span className="font-bold text-synchro-emerald px-1.5 py-0.5 rounded bg-synchro-emerald/10 border border-synchro-emerald/20">
                      {incident.mttr}
                    </span>
                    <StatusBadge status={incident.status} label={incident.status} />
                  </div>
                </div>

                <div className="text-xs font-sans text-synchro-textMain leading-relaxed">
                  <strong className="font-mono text-synchro-textDim text-[11px] uppercase block sm:inline sm:mr-2">
                    Anomaly:
                  </strong>
                  {incident.detected_anomaly}
                </div>

                <div className="p-2.5 rounded bg-synchro-container border border-synchro-border/60 text-xs font-mono text-synchro-textMuted flex items-start gap-2">
                  <RotateCcw className="w-3.5 h-3.5 text-synchro-cyan shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <span className="text-synchro-cyan font-semibold mr-1">Self-Healing Remedy:</span>
                    <span>{incident.remedy}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
