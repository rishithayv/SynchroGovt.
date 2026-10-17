import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
  FileText,
  Copy,
  Check,
  ExternalLink,
  PlusCircle,
  HelpCircle,
  ArrowRight,
  AlertTriangle,
  Lock,
  RefreshCw,
  X,
} from 'lucide-react';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorBanner from '../common/ErrorBanner';
import EmptyState from '../common/EmptyState';
import SyntheticEnvBanner from '../overview/SyntheticEnvBanner';
import SubmitDemoApplicationModal from './SubmitDemoApplicationModal';
import { trackCitizenApplication } from '../../api';

// Citizen lifecycle stages mapping for progress stepper
const CITIZEN_STAGES = [
  { index: '01', title: 'Intake & Ingestion', threshold: 15 },
  { index: '02', title: 'Document Scrutiny', threshold: 35 },
  { index: '03', title: 'Department Review', threshold: 55 },
  { index: '04', title: 'Authority Approval', threshold: 75 },
  { index: '05', title: 'Certificate Generation', threshold: 90 },
  { index: '06', title: 'Delivered / Completed', threshold: 100 },
];

/**
 * Returns plain-language citizen explanation of what the current stage means and next steps.
 */
function getCitizenStageExplanation(currentStage, status) {
  if (status === 'COMPLETED' || (currentStage && currentStage.includes('COMPLETED'))) {
    return {
      meaning: 'Your civic application has completed all statutory scrutiny stages and has been formally approved.',
      nextStep: 'Digital certificate is compiled and sealed. No further citizen action is required.',
    };
  }
  if (currentStage?.includes('01') || currentStage?.includes('SUBMITTED')) {
    return {
      meaning: 'Your application has been safely ingested through the public gateway and sealed with SHA-256 integrity.',
      nextStep: 'Administrative staff are scheduled to begin statutory document verification.',
    };
  }
  if (currentStage?.includes('02') || currentStage?.includes('DOCUMENT')) {
    return {
      meaning: 'Your identity and address proofs are undergoing automated checklist scrutiny.',
      nextStep: 'Upon checklist clearance, the dossier will move to department field verification.',
    };
  }
  if (currentStage?.includes('03') || currentStage?.includes('REVENUE')) {
    return {
      meaning: 'Department case officers are cross-referencing land, revenue, or municipal records.',
      nextStep: 'Dossier will be submitted to the Competent Authority for statutory approval.',
    };
  }
  if (currentStage?.includes('04') || currentStage?.includes('APPROVAL')) {
    return {
      meaning: 'The Sub-Divisional Magistrate or designated Authority is reviewing the case file.',
      nextStep: 'Final statutory sanction and digital certificate cryptographic signing.',
    };
  }
  if (currentStage?.includes('05') || currentStage?.includes('CERTIFICATE')) {
    return {
      meaning: 'Statutory approval granted. The electronic certificate is being compiled with secure QR watermarking.',
      nextStep: 'Delivery to your citizen dashboard for immediate download.',
    };
  }
  return {
    meaning: 'Your application is progressing through normal statutory government workflow.',
    nextStep: 'Our automated scheduler actively monitors dwell time to ensure statutory SLA adherence.',
  };
}

export default function CitizenTrackingPortal({ className = '' }) {
  const [referenceInput, setReferenceInput] = useState('SG-2025-1001');
  const [trackedId, setTrackedId] = useState('');
  const [trackingData, setTrackingData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isNotFound, setIsNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  // Demo submission modal state
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);

  // Track application by ID
  const handleTrack = useCallback(async (idToTrack) => {
    const cleanId = (typeof idToTrack === 'string' ? idToTrack : '').trim();
    if (!cleanId) {
      setError('Please enter a valid application reference ID (e.g. SG-2025-1001).');
      return;
    }

    setIsLoading(true);
    setError(null);
    setIsNotFound(false);
    setTrackingData(null);
    setTrackedId(cleanId);

    try {
      const data = await trackCitizenApplication(cleanId);
      setTrackingData(data);
    } catch (err) {
      if (err.status === 404 || err.message?.toLowerCase().includes('not found')) {
        setIsNotFound(true);
      } else {
        setError(err.message || 'Unable to communicate with the citizen tracking gateway.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load with default sample
  useEffect(() => {
    handleTrack('SG-2025-1001');
  }, [handleTrack]);

  // Copy reference ID
  const copyToClipboard = (text) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Callback when a demo application is created
  const handleDemoApplicationCreated = (newRefId) => {
    setReferenceInput(newRefId);
    handleTrack(newRefId);
  };

  const progress = trackingData?.progress_percentage || 0;
  const explanation = trackingData
    ? getCitizenStageExplanation(trackingData.current_stage, trackingData.status || '')
    : null;

  return (
    <div className={`space-y-6 ${className}`} role="region" aria-label="Citizen Tracking Portal">
      {/* 1. Mandatory Synthetic Environment Disclaimer */}
      <SyntheticEnvBanner />

      {/* 2. Portal Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-synchro-border gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded bg-synchro-card text-synchro-cyan border border-synchro-border">
            <Search className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-sans tracking-tight text-synchro-textMain">
              Public Citizen Service Delivery Portal
            </h1>
            <p className="text-xs text-synchro-textMuted font-mono">
              Live non-PII tracking, statutory SLA countdown, and cryptographically verified delivery seals
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            icon={PlusCircle}
            onClick={() => setIsDemoModalOpen(true)}
            aria-label="Submit demo application"
          >
            Submit Demo Application
          </Button>
        </div>
      </div>

      {/* 3. Search & Track Control Bar */}
      <div className="p-5 rounded-lg border border-synchro-border bg-synchro-container shadow-sm space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleTrack(referenceInput);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <label htmlFor="citizen-ref-input" className="sr-only">
              Enter Application Reference ID
            </label>
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-synchro-textDim">
              <Search className="w-4 h-4" aria-hidden="true" />
            </div>
            <input
              id="citizen-ref-input"
              type="text"
              value={referenceInput}
              onChange={(e) => setReferenceInput(e.target.value)}
              placeholder="Enter reference ID (e.g. SG-2025-1001, SG-2025-1805)..."
              className="w-full pl-10 pr-9 py-2.5 rounded bg-synchro-card border border-synchro-border text-sm font-mono text-synchro-textMain placeholder-synchro-textDim focus:border-synchro-cyan focus-visible:ring-1 focus-visible:ring-synchro-cyan focus:outline-none transition-colors"
            />
            {referenceInput && (
              <button
                type="button"
                onClick={() => setReferenceInput('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-synchro-textDim hover:text-synchro-textMain"
                aria-label="Clear reference ID"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            icon={Search}
            isLoading={isLoading}
            className="sm:w-auto w-full"
          >
            Track Application
          </Button>
        </form>

        {/* Quick Sample IDs */}
        <div className="pt-2 border-t border-synchro-border/60 flex items-center justify-between text-xs font-mono text-synchro-textDim flex-wrap gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span>Quick Samples:</span>
            <button
              type="button"
              onClick={() => {
                setReferenceInput('SG-2025-1001');
                handleTrack('SG-2025-1001');
              }}
              className="px-2 py-0.5 rounded bg-synchro-card text-synchro-cyan hover:bg-synchro-elevated border border-synchro-border text-[11px] transition-colors"
            >
              SG-2025-1001 (Nominal)
            </button>
            <button
              type="button"
              onClick={() => {
                setReferenceInput('SG-2025-1805');
                handleTrack('SG-2025-1805');
              }}
              className="px-2 py-0.5 rounded bg-synchro-card text-synchro-amber hover:bg-synchro-elevated border border-synchro-border text-[11px] transition-colors"
            >
              SG-2025-1805 (Breached)
            </button>
            <button
              type="button"
              onClick={() => {
                setReferenceInput('SG-2025-2773');
                handleTrack('SG-2025-2773');
              }}
              className="px-2 py-0.5 rounded bg-synchro-card text-synchro-emerald hover:bg-synchro-elevated border border-synchro-border text-[11px] transition-colors"
            >
              SG-2025-2773 (Submitted)
            </button>
          </div>

          <span className="text-[11px]">Zero Real PII • Public Registry View</span>
        </div>
      </div>

      {/* 4. Tracking Results Section */}
      {isLoading ? (
        <div className="p-12 rounded-lg border border-synchro-border bg-synchro-container flex items-center justify-center">
          <LoadingSpinner label={`Querying public records for ${referenceInput}...`} size="lg" />
        </div>
      ) : isNotFound ? (
        <div className="p-8 rounded-lg border border-synchro-border bg-synchro-container">
          <EmptyState
            icon={Search}
            title="Reference ID Not Found"
            description={`No application matching reference "${trackedId}" was found in the public records registry. Please verify the ID format or dispatch a synthetic demo application.`}
            actionLabel="Submit Demo Application"
            onAction={() => setIsDemoModalOpen(true)}
          />
        </div>
      ) : error ? (
        <div className="p-6 rounded-lg border border-synchro-border bg-synchro-container">
          <ErrorBanner message={error} onRetry={() => handleTrack(trackedId)} />
        </div>
      ) : trackingData ? (
        <div className="space-y-6">
          {/* Main Record Header Card */}
          <div className="p-6 rounded-lg border border-synchro-border bg-synchro-container shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-synchro-border gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono text-synchro-textDim uppercase">
                    APPLICATION REFERENCE
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(trackingData.reference_id)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-synchro-card hover:bg-synchro-elevated text-synchro-cyan border border-synchro-border text-[11px] font-mono transition-colors"
                    title="Copy reference ID to clipboard"
                    aria-label={`Copy reference ID ${trackingData.reference_id}`}
                  >
                    {copied ? <Check className="w-3 h-3 text-synchro-emerald" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold font-mono text-synchro-cyan mt-1">
                  {trackingData.reference_id}
                </h2>
                <p className="text-sm font-sans text-synchro-textMain mt-1">
                  {trackingData.service_title}
                </p>
              </div>

              <div className="flex flex-col sm:items-end gap-1.5 self-start sm:self-auto font-mono text-xs">
                <StatusBadge
                  status={trackingData.current_stage?.includes('06') ? 'COMPLETED' : 'IN_PROGRESS'}
                  label={trackingData.current_stage || 'IN WORKFLOW'}
                />
                <span className="text-[11px] text-synchro-textDim">
                  Applicant: <strong className="text-synchro-textMuted">{trackingData.applicant_alias}</strong>
                </span>
              </div>
            </div>

            {/* Quick Metadata Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
              <div className="p-3 rounded bg-synchro-card border border-synchro-border">
                <span className="text-[10px] text-synchro-textDim block">SUBMISSION DATE</span>
                <span className="font-semibold text-synchro-textMain block mt-0.5">
                  {trackingData.submission_date}
                </span>
              </div>
              <div className="p-3 rounded bg-synchro-card border border-synchro-border">
                <span className="text-[10px] text-synchro-textDim block">STATUTORY BENCHMARK</span>
                <span className="font-semibold text-synchro-cyan block mt-0.5">
                  {trackingData.statutory_sla}
                </span>
              </div>
              <div className="p-3 rounded bg-synchro-card border border-synchro-border">
                <span className="text-[10px] text-synchro-textDim block">CURRENT STAGE</span>
                <span className="font-semibold text-synchro-textMain truncate block mt-0.5" title={trackingData.current_stage}>
                  {trackingData.current_stage}
                </span>
              </div>
              <div className="p-3 rounded bg-synchro-card border border-synchro-border">
                <span className="text-[10px] text-synchro-textDim block">ESTIMATED DISPOSITION</span>
                <span className="font-semibold text-synchro-emerald truncate block mt-0.5" title={trackingData.estimated_disposition}>
                  {trackingData.estimated_disposition}
                </span>
              </div>
            </div>

            {/* Progress Stepper & Bar */}
            <div className="pt-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-synchro-textMuted uppercase font-semibold">
                  Lifecycle Progress
                </span>
                <span className="text-synchro-cyan font-bold text-sm">
                  {progress}% Complete
                </span>
              </div>

              {/* Progress Bar */}
              <div className="h-2 w-full bg-synchro-subtle rounded-full overflow-hidden border border-synchro-border">
                <div
                  className="h-full bg-gradient-to-r from-synchro-cyan to-synchro-emerald rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(5, progress))}%` }}
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-label="Application lifecycle progress"
                />
              </div>

              {/* Stage Stepper Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2">
                {CITIZEN_STAGES.map((s) => {
                  const isDone = progress >= s.threshold;
                  const isCurrent =
                    progress < s.threshold &&
                    progress >= (CITIZEN_STAGES[CITIZEN_STAGES.indexOf(s) - 1]?.threshold || 0);

                  let bg = 'bg-synchro-card text-synchro-textDim border-synchro-border';
                  if (isDone) {
                    bg = 'bg-synchro-emerald/15 text-synchro-emerald border-synchro-emerald/30 font-medium';
                  } else if (isCurrent) {
                    bg = 'bg-synchro-cyan/15 text-synchro-cyan border-synchro-cyan/40 font-bold animate-pulse';
                  }

                  return (
                    <div
                      key={s.index}
                      className={`p-2 rounded border text-center font-mono text-[11px] space-y-1 ${bg}`}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>{isDone ? '✓' : s.index}</span>
                      </div>
                      <div className="truncate text-[10px]" title={s.title}>
                        {s.title}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Citizen Guidance & Meaning Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Plain language explanation */}
            <div className="p-5 rounded-lg border border-synchro-border bg-synchro-container space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-synchro-cyan">
                <HelpCircle className="w-4 h-4" aria-hidden="true" />
                <h3 className="font-semibold text-xs uppercase font-mono tracking-wider">
                  What This Stage Means
                </h3>
              </div>
              <p className="text-xs text-synchro-textMain leading-relaxed font-sans">
                {explanation.meaning}
              </p>
              <div className="pt-2 border-t border-synchro-border/60 text-xs">
                <span className="font-mono text-[10px] text-synchro-textDim uppercase block">
                  NEXT EXPECTED ACTION:
                </span>
                <p className="text-synchro-textMuted font-sans mt-0.5">
                  {explanation.nextStep}
                </p>
              </div>
            </div>

            {/* Autonomous Self-Healing Notice */}
            <div className="p-5 rounded-lg border border-synchro-border bg-synchro-container space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-synchro-emerald">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <h3 className="font-semibold text-xs uppercase font-mono tracking-wider">
                  Automated Self-Healing Telemetry
                </h3>
              </div>
              <p className="text-xs text-synchro-textMain leading-relaxed font-sans">
                {trackingData.self_healing_status}
              </p>
              <div className="pt-2 border-t border-synchro-border/60 text-xs font-mono text-synchro-textDim">
                <span>Autonomous queue balance verified by node runtime.</span>
              </div>
            </div>
          </div>

          {/* Cryptographic Digital Seal Strip */}
          <div className="p-4 rounded-lg border border-synchro-border bg-synchro-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded bg-synchro-container text-synchro-emerald border border-synchro-border shrink-0">
                <Lock className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-synchro-textMain">
                    DIGITAL VERIFICATION SEAL
                  </span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] bg-synchro-emerald/15 text-synchro-emerald border border-synchro-emerald/30 font-semibold">
                    {trackingData.verification_seal?.hash_status || 'SHA256:VALID'}
                  </span>
                </div>
                <p className="text-[11px] text-synchro-textMuted truncate mt-0.5" title={trackingData.verification_seal?.token_id}>
                  Token: {trackingData.verification_seal?.token_id}
                </p>
              </div>
            </div>

            <div className="text-[11px] text-synchro-textDim self-start sm:self-auto shrink-0">
              Issued by: <strong className="text-synchro-textMuted">{trackingData.verification_seal?.issued_by}</strong>
            </div>
          </div>
        </div>
      ) : null}

      {/* 5. Submit Demo Application Modal */}
      <SubmitDemoApplicationModal
        isOpen={isDemoModalOpen}
        onClose={() => setIsDemoModalOpen(false)}
        onApplicationCreated={handleDemoApplicationCreated}
      />
    </div>
  );
}
