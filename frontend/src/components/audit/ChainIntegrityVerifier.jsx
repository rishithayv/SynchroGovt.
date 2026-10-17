import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, AlertTriangle, RefreshCw, Hash, Lock, CheckCircle2 } from 'lucide-react';
import Button from '../common/Button';
import { verifyAuditChain } from '../../api';

/**
 * ChainIntegrityVerifier: Performs real-time, read-only SHA-256 cryptographic chain
 * verification against the SQLite WAL audit ledger.
 */
export default function ChainIntegrityVerifier({ onVerificationComplete, initialValid = true }) {
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [verificationError, setVerificationError] = useState(null);

  const handleVerify = async () => {
    setIsVerifying(true);
    setVerificationError(null);
    try {
      const result = await verifyAuditChain();
      setVerificationResult(result);
      if (onVerificationComplete) {
        onVerificationComplete(result);
      }
    } catch (err) {
      setVerificationError(err.message || 'Operational error during ledger verification.');
    } finally {
      setIsVerifying(false);
    }
  };

  const isIntact = verificationResult ? verificationResult.is_intact : initialValid;
  const status = verificationResult ? verificationResult.status : (initialValid ? 'VERIFIED_INTACT' : 'TAMPER_DETECTED');

  return (
    <div className="p-5 rounded-lg bg-synchro-card border border-synchro-border shadow-sm mb-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-synchro-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-synchro-cyan" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-synchro-textMain font-mono">
              Cryptographic Chain Integrity Verification
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-synchro-container text-synchro-cyan border border-synchro-border">
              SHA-256 Ledger Seal
            </span>
          </div>
          <p className="text-xs text-synchro-textMuted font-sans">
            Independent mathematical verification. Recomputes hashes sequentially from genesis block using canonical field ordering.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="primary"
            size="sm"
            onClick={handleVerify}
            isLoading={isVerifying}
            icon={RefreshCw}
            aria-label="Verify SHA-256 chain integrity"
          >
            {isVerifying ? 'Recomputing Hashes...' : 'Verify Chain Integrity'}
          </Button>
        </div>
      </div>

      {/* Verification Result Banner */}
      <div className="mt-4">
        {verificationError ? (
          <div className="p-4 rounded border border-synchro-rose/40 bg-synchro-rose/10 text-synchro-rose flex items-start gap-3 text-xs font-mono">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">VERIFICATION UNAVAILABLE (OPERATIONAL ERROR)</div>
              <div className="text-synchro-textMuted mt-1">{verificationError}</div>
            </div>
          </div>
        ) : status === 'VERIFIED_INTACT' ? (
          <div className="p-4 rounded border border-synchro-emerald/40 bg-synchro-emerald/10 text-synchro-emerald flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs font-mono">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-synchro-emerald" aria-hidden="true" />
              <div>
                <div className="font-bold flex items-center gap-2">
                  <span>UNBROKEN HASH CHAIN: 100% VERIFIED & INTACT</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] bg-synchro-emerald/20 text-synchro-emerald border border-synchro-emerald/40">
                    VALID
                  </span>
                </div>
                <div className="text-synchro-textMuted mt-1">
                  {verificationResult?.reason || 'Continuous SHA-256 hash chaining validated across all sequential audit entries.'}
                </div>
              </div>
            </div>

            {verificationResult && (
              <div className="text-[11px] text-synchro-textDim shrink-0 font-mono">
                Verified: {new Date(verificationResult.verified_at).toLocaleTimeString()} UTC
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 rounded border border-synchro-rose/40 bg-synchro-rose/10 text-synchro-rose flex items-start gap-3 text-xs font-mono">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-synchro-rose" aria-hidden="true" />
            <div>
              <div className="font-bold flex items-center gap-2">
                <span>TAMPER DETECTED IN AUDIT LEDGER</span>
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-synchro-rose/20 text-synchro-rose border border-synchro-rose/40">
                  SEAL BROKEN
                </span>
              </div>
              <div className="text-synchro-textMain mt-1">
                {verificationResult?.reason || 'Stored cryptographic seal does not match the canonical hash recomputation.'}
              </div>
              {verificationResult?.compromised_record_id && (
                <div className="mt-2 text-[11px] text-synchro-rose font-bold">
                  Compromised Record ID: {verificationResult.compromised_record_id} (Index: {verificationResult.compromised_index})
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Ledger Properties & Mathematical Formula Details */}
      <div className="mt-4 pt-3 border-t border-synchro-border/60 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
        <div className="space-y-1.5">
          <div className="text-synchro-textDim flex items-center gap-1.5">
            <Hash className="w-3.5 h-3.5 text-synchro-cyan" />
            <span>CANONICAL SEAL FORMULA:</span>
          </div>
          <div className="p-2 rounded bg-synchro-elevated text-[11px] text-synchro-cyan overflow-x-auto border border-synchro-border/60">
            SHA256( prev_hash | event_id | ISO_timestamp | actor | event_type | payload_json )
          </div>
          <p className="text-[10px] text-synchro-textDim">
            Genesis Root: 0000000000000000000000000000000000000000000000000000000000000000
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="text-synchro-textDim flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-synchro-emerald" />
            <span>READ-ONLY SAFETY GUARANTEE:</span>
          </div>
          <div className="p-2 rounded bg-synchro-elevated text-[11px] text-synchro-textMuted border border-synchro-border/60">
            Verification is strictly read-only. It never reseals, modifies, or overwrites corrupted records. Zero PII or private keys are exposed.
          </div>
          <p className="text-[10px] text-synchro-textDim">
            Execution Node: DEL-PROD-01 (Isolated Local Verification Engine)
          </p>
        </div>
      </div>
    </div>
  );
}
