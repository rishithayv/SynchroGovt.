import React, { useEffect, useRef } from 'react';
import { AlertCircle, Zap, X } from 'lucide-react';
import Button from '../common/Button';
import ErrorBanner from '../common/ErrorBanner';

/**
 * ExpediteConfirmDialog: Accessible confirmation modal for priority desk re-ranking.
 * Prevents accidental or duplicate synthetic record mutations.
 */
export default function ExpediteConfirmDialog({
  isOpen,
  applicationId,
  currentStatus,
  onClose,
  onConfirm,
  isSubmitting = false,
  error = null,
}) {
  const cancelBtnRef = useRef(null);

  // Focus trap / auto-focus on cancel button when opened
  useEffect(() => {
    if (isOpen && cancelBtnRef.current) {
      cancelBtnRef.current.focus();
    }
  }, [isOpen]);

  // Handle Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="expedite-title"
      aria-describedby="expedite-desc"
    >
      <div className="relative w-full max-w-md rounded-lg border border-synchro-border bg-synchro-container p-6 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-synchro-border">
          <div className="flex items-center gap-2 text-synchro-amber">
            <Zap className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h3 id="expedite-title" className="text-base font-semibold text-synchro-textMain">
              Confirm Priority Expedite
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1 rounded text-synchro-textMuted hover:text-synchro-textMain hover:bg-synchro-card border border-transparent hover:border-synchro-border transition-colors disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-synchro-cyan focus-visible:outline-none"
            aria-label="Close confirmation dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-3">
          <p id="expedite-desc" className="text-xs font-sans text-synchro-textMuted">
            You are about to trigger automated desk priority re-ranking for application{' '}
            <strong className="font-mono text-synchro-cyan">{applicationId}</strong> (current status:{' '}
            <span className="font-mono font-bold text-synchro-textMain">{currentStatus}</span>).
          </p>

          <div className="p-3 rounded bg-synchro-subtle border border-synchro-border text-xs font-mono space-y-1.5 text-synchro-textDim">
            <div className="flex items-center gap-1.5 text-synchro-amber font-semibold text-[11px]">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Synthetic Audit Impact</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              This will re-score the dossier risk, move the item to the head of the processing queue, and append a cryptographically sealed milestone to the SHA-256 audit ledger.
            </p>
          </div>

          {error && <ErrorBanner message={error} />}
        </div>

        {/* Actions */}
        <div className="pt-2 flex items-center justify-end gap-3 border-t border-synchro-border/60">
          <Button
            ref={cancelBtnRef}
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onConfirm}
            isLoading={isSubmitting}
            icon={Zap}
          >
            Confirm Expedite
          </Button>
        </div>
      </div>
    </div>
  );
}
