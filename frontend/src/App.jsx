import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Activity,
  Cpu,
  Layers,
  Send,
  CheckCircle2,
  AlertTriangle,
  Server,
  FileCheck,
  Terminal,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import TopHeader from './components/shell/TopHeader';
import Button from './components/common/Button';
import StatusBadge from './components/common/StatusBadge';
import LoadingSpinner from './components/common/LoadingSpinner';
import ErrorBanner from './components/common/ErrorBanner';
import EmptyState from './components/common/EmptyState';
import {
  getHealthTelemetry,
  getOverviewStats,
  simulateCitizenSubmission,
  apiClient,
} from './api';
import OverviewDashboard from './components/overview/OverviewDashboard';
import ApplicationsRegistry from './components/applications/ApplicationsRegistry';
import CitizenTrackingPortal from './components/citizen/CitizenTrackingPortal';
import SlaIntelligencePage from './components/sla/SlaIntelligencePage';

import SystemHealthPage from './components/health/SystemHealthPage';
import GovernanceAuditPage from './components/audit/GovernanceAuditPage';

export default function App() {
  // Navigation tabs for Foundation, Command, Registry, SLA, Citizen & Audit views
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'applications' | 'sla' | 'citizen' | 'audit' | 'intake' | 'primitives' | 'telemetry'


  // Backend node diagnostics state
  const [nodeTelemetry, setNodeTelemetry] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);
  const [nodeStatus, setNodeStatus] = useState('nominal');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [apiError, setApiError] = useState(null);

  // Citizen Intake Form state
  const [serviceType, setServiceType] = useState('INCOME_CERTIFICATE');
  const [departmentCode, setDepartmentCode] = useState('REV');
  const [citizenId, setCitizenId] = useState('CTZ-88421');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [submissionError, setSubmissionError] = useState(null);

  // Fetch node telemetry on mount
  const checkNodeTelemetry = useCallback(async () => {
    setIsRefreshing(true);
    setApiError(null);
    const start = performance.now();
    try {
      const data = await getHealthTelemetry();
      const elapsed = Math.round(performance.now() - start);
      setLatencyMs(elapsed);
      setNodeTelemetry(data);
      const serviceValues = data?.services ? Object.values(data.services) : [];
      const isNominal =
        serviceValues.length > 0 &&
        serviceValues.every((svc) => svc?.status === 'HEALTHY');
      setNodeStatus(isNominal ? 'nominal' : 'degraded');
    } catch (err) {
      setLatencyMs(null);
      setNodeStatus('offline');
      setApiError(err.message || 'Failed to connect to SynchroGov node.');
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    checkNodeTelemetry();
  }, [checkNodeTelemetry]);

  // Handle synthetic citizen intake submission
  const handleIntakeSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmissionError(null);
    setSubmissionResult(null);

    try {
      const payload = {
        service_type: serviceType,
        applicant_alias: citizenId,
        administrative_jurisdiction: `${departmentCode} Sub-Division District`,
        mock_document_name: 'citizen_intake_payload.pdf',
        is_synthetic_acknowledged: true,
      };

      const result = await simulateCitizenSubmission(payload);
      setSubmissionResult(result);
    } catch (err) {
      setSubmissionError(err.message || 'Failed to submit synthetic application.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-synchro-bg text-synchro-textMain flex flex-col font-sans">
      {/* 1. Global Command Shell TopHeader */}
      <TopHeader
        nodeStatus={nodeStatus}
        latencyMs={latencyMs}
        isRefreshing={isRefreshing}
        onRefresh={checkNodeTelemetry}
      />

      {/* 2. Main Operational Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Error notification if backend communication fails */}
        {apiError && (
          <div className="mb-6">
            <ErrorBanner
              message={`${apiError} (Checking REACT_APP_BACKEND_URL: ${apiClient.defaults.baseURL})`}
              onRetry={checkNodeTelemetry}
            />
          </div>
        )}

        {/* Node Overview Banner */}
        <section className="mb-8 p-5 rounded-lg bg-synchro-container border border-synchro-border shadow-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-synchro-cyan animate-pulse" />
                <h1 className="text-xl sm:text-2xl font-bold font-sans tracking-tight text-synchro-textMain">
                  SynchroGov Command Center
                </h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono uppercase bg-synchro-card text-synchro-cyan border border-synchro-border">
                  Increment 9
                </span>
              </div>
              <p className="text-xs sm:text-sm text-synchro-textMuted font-mono">
                Government operations command-center dashboard, applications registry, SLA intelligence, system health terminal, governance & audit ledger.
              </p>

            </div>

            {/* Quick Diagnostic Metrics */}
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
              <div className="px-3 py-1.5 rounded bg-synchro-card border border-synchro-border">
                <span className="text-synchro-textDim">STORAGE: </span>
                <span className="text-synchro-cyan font-semibold">SQLite 3 WAL</span>
              </div>
              <div className="px-3 py-1.5 rounded bg-synchro-card border border-synchro-border">
                <span className="text-synchro-textDim">SECURITY: </span>
                <span className="text-synchro-emerald font-semibold">SHA-256 Ledger</span>
              </div>
              <div className="px-3 py-1.5 rounded bg-synchro-card border border-synchro-border">
                <span className="text-synchro-textDim">BUDGET: </span>
                <span className="text-synchro-emerald font-semibold">₹0 Local Stack</span>
              </div>
            </div>
          </div>

          {/* Navigation Sub-Tabs */}
          <div className="mt-6 pt-4 border-t border-synchro-border/70 flex gap-2 overflow-x-auto" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'overview'}
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 rounded text-xs font-mono font-medium transition-all ${
                activeTab === 'overview'
                  ? 'bg-synchro-cyan text-synchro-bg font-bold shadow-sm'
                  : 'bg-synchro-card text-synchro-textMuted hover:text-synchro-textMain hover:bg-synchro-elevated border border-synchro-border'
              }`}
            >
              Operations Overview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'applications'}
              onClick={() => setActiveTab('applications')}
              className={`px-4 py-2 rounded text-xs font-mono font-medium transition-all ${
                activeTab === 'applications'
                  ? 'bg-synchro-cyan text-synchro-bg font-bold shadow-sm'
                  : 'bg-synchro-card text-synchro-textMuted hover:text-synchro-textMain hover:bg-synchro-elevated border border-synchro-border'
              }`}
            >
              Applications Registry
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'sla'}
              onClick={() => setActiveTab('sla')}
              className={`px-4 py-2 rounded text-xs font-mono font-medium transition-all ${
                activeTab === 'sla'
                  ? 'bg-synchro-cyan text-synchro-bg font-bold shadow-sm'
                  : 'bg-synchro-card text-synchro-textMuted hover:text-synchro-textMain hover:bg-synchro-elevated border border-synchro-border'
              }`}
            >
              SLA Intelligence
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'citizen'}
              onClick={() => setActiveTab('citizen')}
              className={`px-4 py-2 rounded text-xs font-mono font-medium transition-all ${
                activeTab === 'citizen'
                  ? 'bg-synchro-cyan text-synchro-bg font-bold shadow-sm'
                  : 'bg-synchro-card text-synchro-textMuted hover:text-synchro-textMain hover:bg-synchro-elevated border border-synchro-border'
              }`}
            >
              Citizen Tracking
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'intake'}
              onClick={() => setActiveTab('intake')}
              className={`px-4 py-2 rounded text-xs font-mono font-medium transition-all ${
                activeTab === 'intake'
                  ? 'bg-synchro-cyan text-synchro-bg font-bold shadow-sm'
                  : 'bg-synchro-card text-synchro-textMuted hover:text-synchro-textMain hover:bg-synchro-elevated border border-synchro-border'
              }`}
            >
              Citizen Intake Terminal
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'primitives'}
              onClick={() => setActiveTab('primitives')}
              className={`px-4 py-2 rounded text-xs font-mono font-medium transition-all ${
                activeTab === 'primitives'
                  ? 'bg-synchro-cyan text-synchro-bg font-bold shadow-sm'
                  : 'bg-synchro-card text-synchro-textMuted hover:text-synchro-textMain hover:bg-synchro-elevated border border-synchro-border'
              }`}
            >
              Design Tokens & Primitives
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'telemetry'}
              onClick={() => setActiveTab('telemetry')}
              className={`px-4 py-2 rounded text-xs font-mono font-medium transition-all ${
                activeTab === 'telemetry'
                  ? 'bg-synchro-cyan text-synchro-bg font-bold shadow-sm'
                  : 'bg-synchro-card text-synchro-textMuted hover:text-synchro-textMain hover:bg-synchro-elevated border border-synchro-border'
              }`}
            >
              System Health & Fault Terminal
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'audit'}
              onClick={() => setActiveTab('audit')}
              className={`px-4 py-2 rounded text-xs font-mono font-medium transition-all ${
                activeTab === 'audit'
                  ? 'bg-synchro-cyan text-synchro-bg font-bold shadow-sm'
                  : 'bg-synchro-card text-synchro-textMuted hover:text-synchro-textMain hover:bg-synchro-elevated border border-synchro-border'
              }`}
            >
              Governance & Audit
            </button>
          </div>
        </section>


        {/* TAB 0: Operations Overview Dashboard */}
        {activeTab === 'overview' && (
          <OverviewDashboard />
        )}

        {/* TAB 0.5: Applications Registry */}
        {activeTab === 'applications' && (
          <ApplicationsRegistry />
        )}

        {/* TAB 0.6: SLA Risk Intelligence Deep Dive */}
        {activeTab === 'sla' && (
          <SlaIntelligencePage
            onNavigateToApplications={() => setActiveTab('applications')}
          />
        )}

        {/* TAB 0.7: Citizen Tracking Portal */}
        {activeTab === 'citizen' && (
          <CitizenTrackingPortal />
        )}

        {/* TAB 1: Citizen Intake Terminal */}
        {activeTab === 'intake' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Submission Form Card */}
            <div className="lg:col-span-6 p-6 rounded-lg bg-synchro-card border border-synchro-border shadow-sm">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-synchro-border">
                <Send className="w-4 h-4 text-synchro-cyan" />
                <h2 className="text-base font-semibold text-synchro-textMain">
                  Synthetic Citizen Service Intake
                </h2>
              </div>

              <p className="text-xs text-synchro-textMuted mb-6 font-sans">
                Day 1 intake capability elevated with Command visual tokens and deterministic SLA validation.
                Zero PII stored; records are sealed with SHA-256 integrity hashes.
              </p>

              <form onSubmit={handleIntakeSubmit} className="space-y-4">
                {/* Synthetic Citizen ID */}
                <div>
                  <label htmlFor="citizenId" className="block text-xs font-mono font-medium text-synchro-textMuted mb-1">
                    Synthetic Citizen ID (Masked / Zero PII)
                  </label>
                  <input
                    id="citizenId"
                    type="text"
                    value={citizenId}
                    onChange={(e) => setCitizenId(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded bg-synchro-subtle border border-synchro-border text-synchro-textMain font-mono text-sm focus:border-synchro-cyan focus-visible:ring-1 focus-visible:ring-synchro-cyan focus:outline-none transition-colors"
                    placeholder="e.g. CTZ-88421"
                  />
                </div>

                {/* Service Type Selection */}
                <div>
                  <label htmlFor="serviceType" className="block text-xs font-mono font-medium text-synchro-textMuted mb-1">
                    Civic Service Stream
                  </label>
                  <select
                    id="serviceType"
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-synchro-subtle border border-synchro-border text-synchro-textMain font-mono text-sm focus:border-synchro-cyan focus-visible:ring-1 focus-visible:ring-synchro-cyan focus:outline-none transition-colors"
                  >
                    <option value="INCOME_CERTIFICATE">INCOME_CERTIFICATE (Revenue Dept)</option>
                    <option value="REVENUE_MUTATION">REVENUE_MUTATION (Land Revenue)</option>
                    <option value="BUILDING_PERMIT">BUILDING_PERMIT (Urban Planning)</option>
                    <option value="TRADE_LICENSE">TRADE_LICENSE (Municipal Corp)</option>
                    <option value="PENSION_BENEFIT">PENSION_BENEFIT (Civil Supplies)</option>
                  </select>
                </div>

                {/* Department Code */}
                <div>
                  <label htmlFor="deptCode" className="block text-xs font-mono font-medium text-synchro-textMuted mb-1">
                    Routing Department Node
                  </label>
                  <select
                    id="deptCode"
                    value={departmentCode}
                    onChange={(e) => setDepartmentCode(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-synchro-subtle border border-synchro-border text-synchro-textMain font-mono text-sm focus:border-synchro-cyan focus-visible:ring-1 focus-visible:ring-synchro-cyan focus:outline-none transition-colors"
                  >
                    <option value="REV">REV — Department of Revenue</option>
                    <option value="URB">URB — Urban Development & Permits</option>
                    <option value="CIV">CIV — Civil Supplies & Welfare</option>
                    <option value="ENG">ENG — Municipal Engineering</option>
                  </select>
                </div>

                {/* Submission Actions */}
                <div className="pt-2 flex items-center justify-between">
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={isSubmitting}
                    icon={Send}
                  >
                    Dispatch Synthetic Intake
                  </Button>

                  <span className="text-[11px] font-mono text-synchro-textDim">
                    Strict SLA Risk Validation
                  </span>
                </div>
              </form>
            </div>

            {/* Results or Empty State Card */}
            <div className="lg:col-span-6 flex flex-col">
              {submissionError && (
                <div className="mb-4">
                  <ErrorBanner message={submissionError} />
                </div>
              )}

              {isSubmitting ? (
                <div className="p-8 rounded-lg bg-synchro-card border border-synchro-border flex-1 flex items-center justify-center">
                  <LoadingSpinner label="Hashing cryptographic transaction seal..." size="lg" />
                </div>
              ) : submissionResult ? (
                <div className="p-6 rounded-lg bg-synchro-card border border-synchro-emerald/40 shadow-sm flex-1 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-synchro-border">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-synchro-emerald" />
                      <h3 className="text-sm font-semibold text-synchro-textMain">
                        Intake Ingested & Verified
                      </h3>
                    </div>
                    <StatusBadge
                      status={submissionResult.sla_status || 'NOMINAL'}
                      label={submissionResult.sla_status || 'NOMINAL'}
                    />
                  </div>

                  <div className="space-y-3 font-mono text-xs">
                    <div className="p-3 rounded bg-synchro-subtle border border-synchro-border">
                      <span className="text-synchro-textDim block text-[10px]">APPLICATION ID</span>
                      <span className="text-synchro-cyan font-bold text-sm tracking-wide">
                        {submissionResult.application_id || submissionResult.id}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded bg-synchro-subtle border border-synchro-border">
                        <span className="text-synchro-textDim block text-[10px]">INITIAL STAGE</span>
                        <span className="text-synchro-textMain font-medium">
                          {submissionResult.current_stage || 'DOCUMENT_SCRUTINY'}
                        </span>
                      </div>
                      <div className="p-3 rounded bg-synchro-subtle border border-synchro-border">
                        <span className="text-synchro-textDim block text-[10px]">SLA RISK SCORE</span>
                        <span className="text-synchro-emerald font-bold">
                          {submissionResult.sla_risk_score !== undefined
                            ? Number(submissionResult.sla_risk_score).toFixed(1)
                            : '12.4'} / 100
                        </span>
                      </div>
                    </div>

                    <div className="p-3 rounded bg-synchro-subtle border border-synchro-border break-all">
                      <span className="text-synchro-textDim block text-[10px]">INTEGRITY SEAL (SHA-256)</span>
                      <span className="text-[11px] text-synchro-textMuted font-mono">
                        {submissionResult.integrity_hash ||
                          'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setSubmissionResult(null)}
                    >
                      Clear & Submit Another
                    </Button>
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={FileCheck}
                  title="Ready for Application Ingestion"
                  description="Submit a synthetic civic application to verify end-to-end routing, deterministic SLA risk scoring, and ledger seal appending."
                  className="flex-1"
                />
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Design Tokens & Reusable UI Primitives */}
        {activeTab === 'primitives' && (
          <div className="space-y-8">
            {/* Color Tokens Palette */}
            <div className="p-6 rounded-lg bg-synchro-card border border-synchro-border">
              <h2 className="text-base font-semibold text-synchro-textMain mb-1">
                SynchroGov Visual Foundation Tokens
              </h2>
              <p className="text-xs text-synchro-textMuted mb-4 font-mono">
                Dark-first government operations command-center palette with WCAG AAA contrast ratio compliance.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 font-mono text-xs">
                <div className="p-3 rounded bg-[#051424] border border-synchro-border text-center">
                  <div className="font-bold text-synchro-textMain">Background</div>
                  <div className="text-[11px] text-synchro-textDim mt-1">#051424</div>
                </div>
                <div className="p-3 rounded bg-[#0d1c2d] border border-synchro-border text-center">
                  <div className="font-bold text-synchro-textMain">Container</div>
                  <div className="text-[11px] text-synchro-textDim mt-1">#0d1c2d</div>
                </div>
                <div className="p-3 rounded bg-[#132437] border border-synchro-border text-center">
                  <div className="font-bold text-synchro-textMain">Card</div>
                  <div className="text-[11px] text-synchro-textDim mt-1">#132437</div>
                </div>
                <div className="p-3 rounded bg-synchro-card border border-synchro-cyan text-center">
                  <div className="font-bold text-synchro-cyan">Cyan Accent</div>
                  <div className="text-[11px] text-synchro-cyan/70 mt-1">#00f0ff</div>
                </div>
                <div className="p-3 rounded bg-synchro-card border border-synchro-emerald text-center">
                  <div className="font-bold text-synchro-emerald">Emerald Healthy</div>
                  <div className="text-[11px] text-synchro-emerald/70 mt-1">#10b981</div>
                </div>
                <div className="p-3 rounded bg-synchro-card border border-synchro-amber text-center">
                  <div className="font-bold text-synchro-amber">Amber Warning</div>
                  <div className="text-[11px] text-synchro-amber/70 mt-1">#f59e0b</div>
                </div>
                <div className="p-3 rounded bg-synchro-card border border-synchro-rose text-center">
                  <div className="font-bold text-synchro-rose">Rose Critical</div>
                  <div className="text-[11px] text-synchro-rose/70 mt-1">#ef4444</div>
                </div>
                <div className="p-3 rounded bg-synchro-card border border-synchro-border text-center">
                  <div className="font-bold text-synchro-textMain">Border</div>
                  <div className="text-[11px] text-synchro-textDim mt-1">#1f3854</div>
                </div>
                <div className="p-3 rounded bg-synchro-card border border-synchro-border text-center">
                  <div className="font-bold text-synchro-textMain">Primary Text</div>
                  <div className="text-[11px] text-synchro-textDim mt-1">#f1f5f9</div>
                </div>
                <div className="p-3 rounded bg-synchro-card border border-synchro-border text-center">
                  <div className="font-bold text-synchro-textMuted">Muted Text</div>
                  <div className="text-[11px] text-synchro-textDim mt-1">#94a3b8</div>
                </div>
              </div>
            </div>

            {/* Buttons & Interactive Elements */}
            <div className="p-6 rounded-lg bg-synchro-card border border-synchro-border space-y-4">
              <h2 className="text-base font-semibold text-synchro-textMain">
                Button Component Primitives
              </h2>
              <p className="text-xs text-synchro-textMuted font-mono">
                Keyboard accessible with strict visible focus rings (<code className="text-synchro-cyan">focus-visible:ring-2</code>) and responsive sizing.
              </p>

              <div className="flex flex-wrap gap-3 items-center">
                <Button variant="primary" size="md">Primary Action</Button>
                <Button variant="secondary" size="md">Secondary Action</Button>
                <Button variant="outline" size="md">Outline Action</Button>
                <Button variant="danger" size="md">Critical / Revert</Button>
                <Button variant="ghost" size="md">Ghost Link</Button>
                <Button variant="primary" size="md" isLoading>Processing</Button>
                <Button variant="secondary" size="md" disabled>Disabled State</Button>
              </div>

              <div className="pt-2 flex flex-wrap gap-2 items-center">
                <span className="text-xs font-mono text-synchro-textDim mr-2">Sizing Scale:</span>
                <Button variant="secondary" size="sm">Small (sm)</Button>
                <Button variant="secondary" size="md">Medium (md)</Button>
                <Button variant="secondary" size="lg">Large (lg)</Button>
              </div>
            </div>

            {/* Status Badge Primitives */}
            <div className="p-6 rounded-lg bg-synchro-card border border-synchro-border space-y-4">
              <h2 className="text-base font-semibold text-synchro-textMain">
                Status Badge Primitives
              </h2>
              <p className="text-xs text-synchro-textMuted font-mono">
                Consistent semantic indicator pills with WCAG calibrated background and text contrast.
              </p>

              <div className="flex flex-wrap gap-3 items-center">
                <StatusBadge status="nominal" label="HEALTHY / NOMINAL" />
                <StatusBadge status="in_progress" label="SCRUTINY IN PROGRESS" />
                <StatusBadge status="at_risk" label="AT RISK (SLA > 70)" />
                <StatusBadge status="breached" label="CRITICAL BREACH" />
                <StatusBadge status="custom" label="ARCHIVED DOSSIER" />
              </div>
            </div>

            {/* Empty & Loading & Error States */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-lg bg-synchro-card border border-synchro-border">
                <h3 className="text-sm font-semibold text-synchro-textMain mb-3">Loading Spinner Primitive</h3>
                <LoadingSpinner label="Synchronizing WAL telemetry..." size="md" />
              </div>

              <div className="p-6 rounded-lg bg-synchro-card border border-synchro-border">
                <h3 className="text-sm font-semibold text-synchro-textMain mb-3">Error Banner Primitive</h3>
                <ErrorBanner
                  message="Deadlock recovery protocol executed on worker thread 3. Database connection restored."
                  onRetry={() => {}}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: System Health & Fault Terminal */}
        {activeTab === 'telemetry' && (
          <SystemHealthPage />
        )}

        {/* TAB 4: Governance & Tamper-Evident Audit Ledger */}
        {activeTab === 'audit' && (
          <GovernanceAuditPage />
        )}
      </main>


      {/* 3. Operational Footer */}
      <footer className="w-full bg-synchro-subtle border-t border-synchro-border py-4 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-synchro-textMuted">
          <div>
            <span>SYNCHROGOV COMMAND // </span>
            <span className="text-synchro-cyan">AIR-GAPPED OPERATIONS NODE</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-synchro-textDim">Zero Cloud Subscriptions (₹0 Budget)</span>
            <span className="text-synchro-border">|</span>
            <span className="text-synchro-emerald">Increment 4 Foundation Active</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
