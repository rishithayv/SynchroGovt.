import React, { useState } from 'react';
import {
  AlertTriangle,
  Flame,
  X,
  Zap,
  CheckSquare,
  Square,
  ShieldAlert,
} from 'lucide-react';
import Button from '../common/Button';
import ErrorBanner from '../common/ErrorBanner';
import { triggerSyntheticFault } from '../../api';

/**
 * SyntheticFaultModal: Accessible confirmation modal for intentional synthetic fault injection.
 * Enforces explicit acknowledgment, prevents duplicate clicks, and provides feedback.
 */
export default function SyntheticFaultModal({
  isOpen,
  onClose,
  onFaultInjected,
}) {
  const [faultType, setFaultType] = useState('WORKER_THREAD_DEADLOCK');
  const [confirmed, setConfirmed] = useState(false);
  const [isInjecting, setIsInjecting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleExecute = async () => {
    if (!confirmed || isInjecting) return;

    setIsInjecting(true);
    setError(null);
    try {
      const res = await triggerSyntheticFault(faultType);
      if (onFaultInjected) {
        onFaultInjected(res);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to inject synthetic fault.');
    } finally {
      setIsInjecting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-synchro-bg/80 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fault-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-lg border border-synchro-rose/40 bg-synchro-container shadow-2xl p-6 space-y-5">
        {/* Modal Header */}
        <div className="flex items-start justify-between pb-3 border-b border-synchro-border gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded bg-synchro-card text-synchro-rose border border-synchro-rose/40">
              <Flame className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="fault-modal-title" className="text-base font-bold text-synchro-textMain">
                Synthetic Fault Injection
              </h2>
              <p className="text-xs text-synchro-rose font-mono">
                Controlled Chaos Engineering // Isolated Demo Harness
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isInjecting}
            className="p-1 rounded text-synchro-textDim hover:text-synchro-textMain hover:bg-synchro-card transition-colors disabled:opacity-50"
            aria-label="Close fault injection modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Warning Callout */}
        <div className="p-3.5 rounded bg-synchro-rose/10 border border-synchro-rose/30 space-y-1.5 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-synchro-rose font-mono">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>MANDATORY SYNTHETIC DEMO SAFEGUARD</span>
          </div>
          <p className="font-sans text-synchro-textMuted leading-relaxed">
            This action injects an intentional fault into the <strong>isolated local test worker harness</strong>. The incident will be registered in the local SQLite incident ledger and recorded in the SHA-256 audit log. No production systems or citizen records are altered.
          </p>
        </div>

        {/* Error message */}
        {error && <ErrorBanner message={error} />}

        {/* Fault Type Selection */}
        <div className="space-y-2">
          <label htmlFor="fault-type-select" className="block text-xs font-mono font-medium text-synchro-textMuted">
            Select Synthetic Anomaly Scenario:
          </label>
          <select
            id="fault-type-select"
            value={faultType}
            onChange={(e) => setFaultType(e.target.value)}
            disabled={isInjecting}
            className="w-full px-3 py-2 rounded bg-synchro-card border border-synchro-border text-xs font-mono text-synchro-textMain focus:border-synchro-rose focus-visible:ring-1 focus-visible:ring-synchro-rose focus:outline-none transition-colors disabled:opacity-50"
          >
            <option value="WORKER_THREAD_DEADLOCK">
              WORKER_THREAD_DEADLOCK (Worker Pool Freeze & SIGTERM Auto-Restart)
            </option>
            <option value="WAL_SYNC_JITTER">
              WAL_SYNC_JITTER (SQLite WAL Checkpoint Sync Latency Spike)
            </option>
            <option value="HEURISTIC_LATENCY_SPIKE">
              HEURISTIC_LATENCY_SPIKE (SLA Engine Computation Surge Simulation)
            </option>
          </select>
        </div>

        {/* Confirmation Checkbox */}
        <label className="flex items-start gap-2.5 p-3 rounded bg-synchro-card border border-synchro-border cursor-pointer select-none">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            disabled={isInjecting}
            className="sr-only"
            aria-label="Confirm intentional fault injection"
          />
          <div className="mt-0.5 text-synchro-cyan shrink-0">
            {confirmed ? (
              <CheckSquare className="w-4 h-4 text-synchro-rose" />
            ) : (
              <Square className="w-4 h-4 text-synchro-textDim" />
            )}
          </div>
          <span className="text-xs font-mono text-synchro-textMuted leading-relaxed">
            I confirm this is an intentional synthetic demo test. Trigger the simulated fault and test automated MTTR self-healing resolution.
          </span>
        </label>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-synchro-border">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={isInjecting}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={Zap}
            isLoading={isInjecting}
            disabled={!confirmed || isInjecting}
            onClick={handleExecute}
            aria-label="Trigger Synthetic Fault"
          >
            Inject Synthetic Fault
          </Button>
        </div>
      </div>
    </div>
  );
}
