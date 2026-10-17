import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  FileText,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Zap,
  Lock,
  ArrowRight,
  UserCheck,
  Building,
  RefreshCw,
} from 'lucide-react';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorBanner from '../common/ErrorBanner';
import ExpediteConfirmDialog from './ExpediteConfirmDialog';
import { getApplicationDossier, expediteApplication } from '../../api';

/**
 * ApplicationDossierModal: Accessible detail modal/drawer presenting comprehensive
 * application dossier lifecycle, stage dwell history, SHA-256 seal, and expedite trigger.
 */
export default function ApplicationDossierModal({
  applicationId,
  isOpen,
  onClose,
  onExpedited,
}) {
  const [dossier, setDossier] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Expedite modal state
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isExpediting, setIsExpediting] = useState(false);
  const [expediteError, setExpediteError] = useState(null);
  const [expediteSuccessMsg, setExpediteSuccessMsg] = useState(null);

  const closeBtnRef = useRef(null);

  // Fetch dossier details
  const fetchDossier = useCallback(async (id) => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getApplicationDossier(id);
      setDossier(data);
    } catch (err) {
      setError(err.message || `Failed to retrieve dossier for ${id}`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && applicationId) {
      setExpediteSuccessMsg(null);
      setExpediteError(null);
      fetchDossier(applicationId);
    }
  }, [isOpen, applicationId, fetchDossier]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && !isConfirmOpen && !isExpediting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isConfirmOpen, isExpediting, onClose]);

  // Focus close button on open
  useEffect(() => {
    if (isOpen && closeBtnRef.current) {
      closeBtnRef.current.focus();
    }
  }, [isOpen, isLoading]);

  // Handle expedite submission
  const handleExpediteConfirm = async () => {
    setIsExpediting(true);
    setExpediteError(null);
    try {
      const result = await expediteApplication(applicationId);
      setIsConfirmOpen(false);
      setExpediteSuccessMsg(result.message || 'Application priority re-ranked successfully.');
      // Refresh local dossier
      await fetchDossier(applicationId);
      // Notify parent list to update
      if (onExpedited) {
        onExpedited(result);
      }
    } catch (err) {
      setExpediteError(err.message || 'Failed to expedite application.');
    } finally {
      setIsExpediting(false);
    }
  };

  if (!isOpen) return null;

  const isCompleted = dossier?.status === 'COMPLETED';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dossier-modal-title"
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl border border-synchro-border bg-synchro-container shadow-2xl overflow-hidden my-auto">
        {/* Header Bar */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-synchro-border bg-synchro-subtle/70 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded bg-synchro-card text-synchro-cyan border border-synchro-border shrink-0">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="dossier-modal-title" className="font-mono text-base sm:text-lg font-bold text-synchro-textMain">
                  {applicationId}
                </h2>
                {dossier && (
                  <StatusBadge status={dossier.status} label={dossier.status} />
                )}
                {dossier && (
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-synchro-card text-synchro-cyan border border-synchro-border">
                    Risk: {dossier.sla_risk_score}/100
                  </span>
                )}
              </div>
              <p className="text-xs text-synchro-textMuted font-mono truncate">
                {dossier?.service_type || 'Civic Service Dossier'} // Citizen Ref: {dossier?.applicant_alias || 'Masked'}
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-synchro-textMuted hover:text-synchro-textMain hover:bg-synchro-card border border-transparent hover:border-synchro-border transition-colors focus-visible:ring-2 focus-visible:ring-synchro-cyan focus-visible:outline-none shrink-0"
            aria-label="Close dossier dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {isLoading ? (
            <div className="py-12 flex items-center justify-center">
              <LoadingSpinner label={`Loading dossier ${applicationId}...`} size="lg" />
            </div>
          ) : error ? (
            <div className="py-6 space-y-4">
              <ErrorBanner message={error} onRetry={() => fetchDossier(applicationId)} />
            </div>
          ) : dossier ? (
            <>
              {/* Success Notification after expedite */}
              {expediteSuccessMsg && (
                <div
                  className="p-3 rounded-lg bg-synchro-emerald/15 border border-synchro-emerald/40 text-synchro-emerald text-xs font-mono flex items-center gap-2"
                  role="status"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{expediteSuccessMsg}</span>
                </div>
              )}

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
                <div className="p-3 rounded bg-synchro-card border border-synchro-border">
                  <span className="text-[10px] text-synchro-textDim block">JURISDICTION</span>
                  <span className="font-semibold text-synchro-textMain truncate block">
                    {dossier.jurisdiction}
                  </span>
                </div>
                <div className="p-3 rounded bg-synchro-card border border-synchro-border">
                  <span className="text-[10px] text-synchro-textDim block">SCHEME ID</span>
                  <span className="font-semibold text-synchro-cyan truncate block">
                    {dossier.scheme_id}
                  </span>
                </div>
                <div className="p-3 rounded bg-synchro-card border border-synchro-border">
                  <span className="text-[10px] text-synchro-textDim block">ASSIGNED DESK</span>
                  <span className="font-semibold text-synchro-textMain truncate block" title={dossier.assigned_officer}>
                    {dossier.assigned_officer || 'Unassigned'}
                  </span>
                </div>
                <div className="p-3 rounded bg-synchro-card border border-synchro-border">
                  <span className="text-[10px] text-synchro-textDim block">SLA DURATION</span>
                  <span className="font-semibold text-synchro-emerald block">
                    {dossier.elapsed_time} / {dossier.overall_sla_target}
                  </span>
                </div>
              </div>

              {/* SHA-256 Cryptographic Seal Strip */}
              <div className="p-3 rounded bg-synchro-subtle border border-synchro-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Lock className="w-4 h-4 text-synchro-emerald shrink-0" aria-hidden="true" />
                  <span className="text-synchro-textDim text-[11px] shrink-0">SHA-256 SEAL:</span>
                  <span className="text-synchro-textMuted text-[11px] truncate" title={dossier.sha256_seal}>
                    {dossier.sha256_seal}
                  </span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-synchro-card text-synchro-emerald border border-synchro-emerald/30 shrink-0 self-start sm:self-auto">
                  VERIFIED INTEGRITY
                </span>
              </div>

              {/* Workflow Stage Timeline */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-synchro-textMuted">
                  Lifecycle Stage History
                </h3>
                <div className="space-y-2">
                  {dossier.stages.map((stage) => {
                    const isDone = stage.status === 'COMPLETED';
                    const isCurrent = stage.status === 'CURRENT';

                    let dotClass = 'bg-synchro-textDim';
                    let borderClass = 'border-synchro-border';
                    if (isDone) {
                      dotClass = 'bg-synchro-emerald text-synchro-bg';
                      borderClass = 'border-synchro-emerald/30 bg-synchro-card';
                    } else if (isCurrent) {
                      dotClass = 'bg-synchro-cyan text-synchro-bg animate-pulse';
                      borderClass = 'border-synchro-cyan/40 bg-synchro-elevated';
                    }

                    return (
                      <div
                        key={stage.name}
                        className={`p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-xs ${borderClass}`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${dotClass}`}
                          >
                            {isDone ? '✓' : stage.index}
                          </div>
                          <div>
                            <span className="font-semibold text-synchro-textMain block">
                              {stage.name}
                            </span>
                            {stage.timestamp && (
                              <span className="text-[10px] text-synchro-textDim">
                                Entered: {stage.timestamp}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-auto text-[11px]">
                          {stage.dwell_time_seconds !== null && stage.dwell_time_seconds !== undefined && (
                            <span className="text-synchro-textMuted">
                              Dwell: {(stage.dwell_time_seconds / 3600).toFixed(1)}h
                            </span>
                          )}
                          {stage.remaining && (
                            <span className="text-synchro-amber font-semibold">
                              {stage.remaining}
                            </span>
                          )}
                          <StatusBadge status={stage.status} label={stage.status} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Audit Milestones */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-synchro-textMuted">
                  Audit Ledger Milestones
                </h3>
                <div className="rounded-lg border border-synchro-border bg-synchro-card divide-y divide-synchro-border/50 overflow-hidden font-mono text-xs">
                  {dossier.audit_trail.map((audit, idx) => (
                    <div key={idx} className="p-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 hover:bg-synchro-elevated/40 transition-colors">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-synchro-cyan font-semibold text-xs">
                            {audit.event}
                          </span>
                          <span className="text-[10px] text-synchro-textDim">
                            {audit.time}
                          </span>
                        </div>
                        <p className="text-[11px] text-synchro-textMuted font-sans">
                          {audit.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* Modal Action Footer */}
        <div className="p-4 border-t border-synchro-border bg-synchro-subtle/80 flex items-center justify-between gap-3 shrink-0">
          <div>
            {isCompleted ? (
              <span className="text-xs font-mono text-synchro-textDim">
                Application Completed (Expedite Not Applicable)
              </span>
            ) : (
              <span className="text-xs font-mono text-synchro-textMuted">
                Desk Priority Re-ranking Available
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>

            {!isCompleted && dossier && (
              <Button
                variant="primary"
                size="sm"
                icon={Zap}
                onClick={() => setIsConfirmOpen(true)}
                disabled={isLoading}
              >
                Expedite Priority
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Expedite Confirmation Modal */}
      <ExpediteConfirmDialog
        isOpen={isConfirmOpen}
        applicationId={applicationId}
        currentStatus={dossier?.status || 'UNKNOWN'}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleExpediteConfirm}
        isSubmitting={isExpediting}
        error={expediteError}
      />
    </div>
  );
}
