import React, { useState } from 'react';
import {
  Flame,
  Zap,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Clock,
  ShieldAlert,
  Server,
  Layers,
} from 'lucide-react';
import Button from '../common/Button';
import SyntheticFaultModal from './SyntheticFaultModal';

/**
 * FaultInjectionTerminal: Safe control panel for intentional synthetic fault testing.
 * Features strict modal confirmation, state feedback, and verified MTTR reporting.
 */
export default function FaultInjectionTerminal({
  onFaultInjected,
  className = '',
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lastInjectionResult, setLastInjectionResult] = useState(null);

  const handleFaultComplete = (result) => {
    setLastInjectionResult(result);
    if (onFaultInjected) {
      onFaultInjected(result);
    }
  };

  return (
    <div
      className={`rounded-lg border border-synchro-rose/40 bg-synchro-container p-5 shadow-sm space-y-4 ${className}`}
      aria-label="Synthetic Fault Injection Terminal"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-synchro-border gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded bg-synchro-card text-synchro-rose border border-synchro-rose/40">
            <Flame className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-bold text-synchro-textMain">
              Synthetic Chaos & Fault Injection Terminal
            </h3>
            <p className="text-xs text-synchro-textMuted font-mono">
              Test automated self-healing loops, SIGTERM thread recycling, and audit logging
            </p>
          </div>
        </div>

        <Button
          variant="danger"
          size="sm"
          icon={Zap}
          onClick={() => setIsModalOpen(true)}
          aria-label="Open synthetic fault trigger modal"
        >
          Inject Synthetic Fault
        </Button>
      </div>

      {/* Synthetic Safety Disclosure */}
      <div className="p-3 rounded bg-synchro-card border border-synchro-border text-xs text-synchro-textMuted flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-synchro-cyan shrink-0 mt-0.5" />
        <div className="font-sans leading-relaxed">
          <strong className="text-synchro-textMain">Isolated Demo Harness: </strong>
          Fault injection executes against mock worker pools in the local demonstration stack. It exercises real SQLite incident transaction commits and SHA-256 audit chaining with zero risk to operational data.
        </div>
      </div>

      {/* Result feedback after injection */}
      {lastInjectionResult && (
        <div
          className="p-4 rounded-lg bg-synchro-card border border-synchro-emerald/40 space-y-3 animate-fadeIn"
          role="status"
          aria-label="Fault injection result"
        >
          <div className="flex items-center justify-between pb-2 border-b border-synchro-border/60">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-synchro-emerald" />
              <span className="font-mono text-xs font-bold text-synchro-emerald">
                Fault Injected & Confirmed by API
              </span>
            </div>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-synchro-emerald/10 text-synchro-emerald border border-synchro-emerald/30">
              {lastInjectionResult.status || 'INJECTED_FOR_DEMO'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
            <div className="p-2 rounded bg-synchro-container border border-synchro-border">
              <span className="text-synchro-textDim block text-[10px]">INCIDENT ID</span>
              <span className="text-synchro-cyan font-bold block mt-0.5">
                {lastInjectionResult.incident_id}
              </span>
            </div>
            <div className="p-2 rounded bg-synchro-container border border-synchro-border">
              <span className="text-synchro-textDim block text-[10px]">AFFECTED SUBSYSTEM</span>
              <span className="text-synchro-textMain font-semibold block mt-0.5">
                {lastInjectionResult.affected_service}
              </span>
            </div>
            <div className="p-2 rounded bg-synchro-container border border-synchro-border">
              <span className="text-synchro-textDim block text-[10px]">RECOVERY MTTR</span>
              <span className="text-synchro-emerald font-bold block mt-0.5">
                {lastInjectionResult.recovery_eta_seconds}s (Self-Healing)
              </span>
            </div>
          </div>

          <p className="text-xs font-sans text-synchro-textMuted">
            {lastInjectionResult.message}
          </p>
        </div>
      )}

      {/* Confirmation Modal */}
      <SyntheticFaultModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onFaultInjected={handleFaultComplete}
      />
    </div>
  );
}
