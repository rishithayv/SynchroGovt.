import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  X,
  FileCheck2,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import Button from '../common/Button';
import ErrorBanner from '../common/ErrorBanner';
import { simulateCitizenSubmission } from '../../api';

/**
 * SubmitDemoApplicationModal: Citizen-facing modal for synthetic service intake.
 * Strictly adheres to backend schema CitizenSimulateSubmissionRequest.
 */
export default function SubmitDemoApplicationModal({
  isOpen,
  onClose,
  onApplicationCreated,
}) {
  const [serviceType, setServiceType] = useState('Income Certificate Issuance');
  const [applicantAlias, setApplicantAlias] = useState('Aarav Sharma (Fictional Demo Name)');
  const [jurisdiction, setJurisdiction] = useState('District Central — Civil Lines Sub-Division');
  const [mockDocumentName, setMockDocumentName] = useState('demo_identity_proof_synthetic.pdf');
  const [isAcknowledged, setIsAcknowledged] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successResult, setSuccessResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setSuccessResult(null);
      setCopied(false);
      if (closeBtnRef.current) {
        closeBtnRef.current.focus();
      }
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAcknowledged) {
      setError('You must acknowledge that this is a synthetic demonstration with zero real personal data.');
      return;
    }
    if (applicantAlias.trim().length < 3) {
      setError('Applicant alias must be at least 3 characters.');
      return;
    }
    if (jurisdiction.trim().length < 3) {
      setError('Administrative jurisdiction must be at least 3 characters.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const payload = {
        service_type: serviceType.trim(),
        applicant_alias: applicantAlias.trim(),
        administrative_jurisdiction: jurisdiction.trim(),
        mock_document_name: mockDocumentName.trim() || 'demo_application_synthetic.pdf',
        is_synthetic_acknowledged: true,
      };

      const res = await simulateCitizenSubmission(payload);
      setSuccessResult(res);
      if (onApplicationCreated) {
        onApplicationCreated(res.generated_reference_id);
      }
    } catch (err) {
      setError(err.message || 'Failed to submit synthetic application.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyReferenceId = (refId) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(refId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-demo-title"
    >
      <div className="relative w-full max-w-lg rounded-xl border border-synchro-border bg-synchro-container shadow-2xl p-6 space-y-4 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-synchro-border">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded bg-synchro-card text-synchro-cyan border border-synchro-border">
              <FileCheck2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="submit-demo-title" className="text-base sm:text-lg font-bold text-synchro-textMain">
                Submit Demo Application
              </h2>
              <p className="text-xs text-synchro-textMuted font-mono">
                Simulate synthetic service intake with cryptographic SHA-256 seal
              </p>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded text-synchro-textMuted hover:text-synchro-textMain hover:bg-synchro-card border border-transparent hover:border-synchro-border transition-colors disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-synchro-cyan focus-visible:outline-none"
            aria-label="Close demo submission dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Success Confirmation View */}
        {successResult ? (
          <div className="space-y-4 py-2">
            <div className="p-4 rounded-lg bg-synchro-emerald/15 border border-synchro-emerald/40 space-y-2">
              <div className="flex items-center gap-2 text-synchro-emerald font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <span>Synthetic Intake Ingested Successfully</span>
              </div>
              <p className="text-xs text-synchro-textMuted font-sans">
                {successResult.disclaimer || 'Fictional demonstration record. Zero PII stored.'}
              </p>
            </div>

            <div className="p-4 rounded-lg bg-synchro-card border border-synchro-border space-y-3 font-mono text-xs">
              <div>
                <span className="text-[10px] text-synchro-textDim block uppercase">
                  Your New Reference Tracking ID:
                </span>
                <div className="flex items-center justify-between mt-1 p-2 rounded bg-synchro-subtle border border-synchro-cyan/40">
                  <span className="text-base sm:text-lg font-bold text-synchro-cyan">
                    {successResult.generated_reference_id}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyReferenceId(successResult.generated_reference_id)}
                    className="p-1.5 rounded bg-synchro-card text-synchro-textMuted hover:text-synchro-cyan border border-synchro-border flex items-center gap-1 text-[11px]"
                    aria-label="Copy reference tracking ID"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-synchro-emerald" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2 rounded bg-synchro-subtle border border-synchro-border">
                  <span className="text-[10px] text-synchro-textDim block">INITIAL STAGE</span>
                  <span className="font-semibold text-synchro-textMain">
                    {successResult.assigned_stage}
                  </span>
                </div>
                <div className="p-2 rounded bg-synchro-subtle border border-synchro-border">
                  <span className="text-[10px] text-synchro-textDim block">INITIAL SLA STATUS</span>
                  <span className="font-semibold text-synchro-emerald">NOMINAL (15% Complete)</span>
                </div>
              </div>

              <div className="p-2 rounded bg-synchro-subtle border border-synchro-border truncate">
                <span className="text-[10px] text-synchro-textDim block">SHA-256 INTAKE SEAL</span>
                <span className="text-[10px] text-synchro-textMuted" title={successResult.intake_hash}>
                  {successResult.intake_hash}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={onClose}
              >
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={ArrowRight}
                onClick={() => {
                  onClose();
                  if (onApplicationCreated) {
                    onApplicationCreated(successResult.generated_reference_id);
                  }
                }}
              >
                Track This Application
              </Button>
            </div>
          </div>
        ) : (
          /* Form View */
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <ErrorBanner message={error} />}

            {/* Disclaimer pill */}
            <div className="p-3 rounded-lg bg-synchro-card border border-synchro-border flex items-start gap-2.5 text-xs">
              <ShieldAlert className="w-4 h-4 text-synchro-cyan shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-synchro-textMuted font-sans">
                This intake simulator generates fictional public records for testing. Do not input real citizen Aadhaar, phone numbers, or private details.
              </p>
            </div>

            {/* Service Type */}
            <div>
              <label htmlFor="service-type-select" className="block text-xs font-mono font-medium text-synchro-textMuted mb-1">
                Government Civic Service
              </label>
              <select
                id="service-type-select"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="w-full px-3 py-2 rounded bg-synchro-card border border-synchro-border text-xs font-mono text-synchro-textMain focus:border-synchro-cyan focus-visible:ring-1 focus-visible:ring-synchro-cyan focus:outline-none"
              >
                <option value="Income Certificate Issuance">Income Certificate Issuance (Revenue Dept)</option>
                <option value="Commercial Trade Licence Renewal">Commercial Trade Licence Renewal (Municipal Corp)</option>
                <option value="Agricultural Land Mutation">Agricultural Land Mutation (Land Records)</option>
                <option value="Commercial Vehicle Fitness Renewal">Commercial Vehicle Fitness Renewal (Transport Dept)</option>
                <option value="Senior Citizen Pension Benefit">Senior Citizen Pension Benefit (Social Welfare)</option>
              </select>
            </div>

            {/* Synthetic Applicant Alias */}
            <div>
              <label htmlFor="applicant-alias-input" className="block text-xs font-mono font-medium text-synchro-textMuted mb-1">
                Fictional Citizen Alias (Non-PII)
              </label>
              <input
                id="applicant-alias-input"
                type="text"
                value={applicantAlias}
                onChange={(e) => setApplicantAlias(e.target.value)}
                required
                minLength={3}
                placeholder="e.g. Aarav Sharma (Fictional Demo Name)"
                className="w-full px-3 py-2 rounded bg-synchro-card border border-synchro-border text-xs font-mono text-synchro-textMain focus:border-synchro-cyan focus-visible:ring-1 focus-visible:ring-synchro-cyan focus:outline-none"
              />
            </div>

            {/* Administrative Jurisdiction */}
            <div>
              <label htmlFor="jurisdiction-input" className="block text-xs font-mono font-medium text-synchro-textMuted mb-1">
                Administrative Jurisdiction
              </label>
              <input
                id="jurisdiction-input"
                type="text"
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
                required
                minLength={3}
                placeholder="e.g. District Central — Civil Lines Sub-Division"
                className="w-full px-3 py-2 rounded bg-synchro-card border border-synchro-border text-xs font-mono text-synchro-textMain focus:border-synchro-cyan focus-visible:ring-1 focus-visible:ring-synchro-cyan focus:outline-none"
              />
            </div>

            {/* Synthetic Document Attachment */}
            <div>
              <label htmlFor="document-name-input" className="block text-xs font-mono font-medium text-synchro-textMuted mb-1">
                Simulated Mock Document Attachment
              </label>
              <input
                id="document-name-input"
                type="text"
                value={mockDocumentName}
                onChange={(e) => setMockDocumentName(e.target.value)}
                placeholder="demo_application_synthetic.pdf"
                className="w-full px-3 py-2 rounded bg-synchro-card border border-synchro-border text-xs font-mono text-synchro-textMain focus:border-synchro-cyan focus-visible:ring-1 focus-visible:ring-synchro-cyan focus:outline-none"
              />
            </div>

            {/* Mandatory Non-PII Acknowledgement */}
            <div className="pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAcknowledged}
                  onChange={(e) => setIsAcknowledged(e.target.checked)}
                  required
                  className="mt-0.5 rounded bg-synchro-card border-synchro-border text-synchro-cyan focus:ring-synchro-cyan"
                />
                <span className="text-xs text-synchro-textMuted font-sans">
                  I acknowledge that this is a simulated demonstration with zero real personal data. All entries are cryptographically sealed to an air-gapped test ledger.
                </span>
              </label>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-synchro-border/60">
              <Button
                variant="secondary"
                size="sm"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                icon={Send}
                isLoading={isSubmitting}
              >
                Dispatch Demo Submission
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
