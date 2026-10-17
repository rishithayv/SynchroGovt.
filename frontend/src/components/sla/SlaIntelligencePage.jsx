import React, { useState, useEffect, useCallback } from 'react';
import {
  Timer,
  AlertTriangle,
  AlertOctagon,
  CheckCircle,
  RefreshCw,
  Sparkles,
  Zap,
  ArrowRight,
  TrendingDown,
  Layers,
  ChevronRight,
  Cpu,
} from 'lucide-react';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorBanner from '../common/ErrorBanner';
import EmptyState from '../common/EmptyState';
import SyntheticEnvBanner from '../overview/SyntheticEnvBanner';
import ApplicationDossierModal from '../applications/ApplicationDossierModal';
import SlaRiskFormulaCard from './SlaRiskFormulaCard';
import ExplainableDossierDetail from './ExplainableDossierDetail';
import AtRiskApplicationsTable from './AtRiskApplicationsTable';
import { getSlaIntelligence, getOverviewStats } from '../../api';

/**
 * SlaIntelligencePage: Complete Increment 7 Operations deep-dive for SLA Risk Intelligence.
 * Visualizes stage dwell chokepoints, top explainable risk dossiers, deterministic heuristic
 * factor attributions, and searchable at-risk applications registry.
 */
export default function SlaIntelligencePage({ className = '', onNavigateToApplications }) {
  // Data state
  const [slaData, setSlaData] = useState(null);
  const [overviewStats, setOverviewStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastRefreshed, setLastRefreshed] = useState(null);

  // Selected dossier for factor inspection
  const [selectedDossier, setSelectedDossier] = useState(null);

  // Full application dossier modal
  const [activeDossierId, setActiveDossierId] = useState(null);
  const [isDossierModalOpen, setIsDossierModalOpen] = useState(false);

  // Load SLA intelligence and summary KPIs
  const loadSlaData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [intelRes, statsRes] = await Promise.allSettled([
        getSlaIntelligence(),
        getOverviewStats(),
      ]);

      if (intelRes.status === 'fulfilled') {
        setSlaData(intelRes.value);
        // Default select top explainable dossier
        if (intelRes.value?.explainable_dossiers?.length > 0) {
          setSelectedDossier(intelRes.value.explainable_dossiers[0]);
        }
      } else {
        throw intelRes.reason;
      }

      if (statsRes.status === 'fulfilled') {
        setOverviewStats(statsRes.value);
      }

      setLastRefreshed(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err) {
      setError(err.message || 'Failed to communicate with SLA intelligence service.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSlaData();
  }, [loadSlaData]);

  // Open full dossier modal
  const handleOpenDossierModal = (dossierId) => {
    setActiveDossierId(dossierId);
    setIsDossierModalOpen(true);
  };

  // Select an application from table to inspect in the explainable panel
  const handleSelectFromTable = (app) => {
    // If the selected app is already in explainable_dossiers, use that full item
    const existing = slaData?.explainable_dossiers?.find(
      (d) => d.dossier_id === app.id || d.dossier_id === app.reference_id
    );
    if (existing) {
      setSelectedDossier(existing);
    } else {
      // Synthesize an explainable item from application table data
      setSelectedDossier({
        dossier_id: app.reference_id || app.id,
        risk_score: app.sla_risk_score || 0,
        severity: app.status || 'AT_RISK',
        overdue_margin: app.time_remaining || 'Active Workflow Stage',
        service_name: app.service_type || 'Civic Application',
        factors: [
          {
            factor: `Active stage: ${app.current_stage || 'IN_PROGRESS'}`,
            penalty: Math.min(50, Math.round((app.sla_risk_score || 0) * 0.5)),
          },
          {
            factor: `Desk department queue: ${app.department_name || app.department_id || 'Operational Desk'}`,
            penalty: Math.min(30, Math.round((app.sla_risk_score || 0) * 0.3)),
          },
          {
            factor: 'Statutory delivery timeline variance',
            penalty: Math.min(20, Math.round((app.sla_risk_score || 0) * 0.2)),
          },
        ],
        recommended_action:
          (app.sla_risk_score || 0) >= 85
            ? 'Self-Healing: Expedite review and balance assigned officer desk queue'
            : 'Monitor queue dwell metrics against statutory SLA ceiling',
        action_type: (app.sla_risk_score || 0) >= 85 ? 'EXECUTE_REROUTE' : 'EXPEDITE_PRIORITY',
      });
    }

    // Scroll to the explainable detail section smoothly
    const detailEl = document.getElementById('sla-factor-detail-panel');
    if (detailEl) {
      detailEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const pipeline = slaData?.pipeline_dwell_latency || [];
  const explainableDossiers = slaData?.explainable_dossiers || [];
  const modelInfo = slaData?.model_info || {};

  // Count chokepoints
  const chokepointsCount = pipeline.filter(
    (item) => item.status === 'CRITICAL_CHOKEPOINT' || (item.actual_hours / item.cap_hours) > 1.0
  ).length;

  return (
    <div className={`space-y-6 ${className}`} role="region" aria-label="SLA Risk Intelligence Deep Dive">
      {/* 1. Synthetic Environment Disclaimer */}
      <SyntheticEnvBanner />

      {/* 2. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-synchro-border gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded bg-synchro-card text-synchro-cyan border border-synchro-border">
            <Timer className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-sans tracking-tight text-synchro-textMain">
              SLA Risk Intelligence & Bottleneck Analytics
            </h1>
            <p className="text-xs text-synchro-textMuted font-mono">
              Deterministic scoring, pipeline dwell chokepoints, and factor explainability
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {lastRefreshed && (
            <span className="text-[11px] font-mono text-synchro-textDim hidden sm:inline">
              SYNCED: {lastRefreshed}
            </span>
          )}
          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            isLoading={isLoading}
            onClick={loadSlaData}
            aria-label="Refresh SLA intelligence data"
          >
            Refresh Telemetry
          </Button>
        </div>
      </div>

      {/* Global Error Banner */}
      {error && (
        <ErrorBanner
          message={error}
          onRetry={loadSlaData}
        />
      )}

      {/* Loading Skeleton */}
      {isLoading && !slaData ? (
        <div className="p-12 rounded-lg border border-synchro-border bg-synchro-container">
          <LoadingSpinner label="Evaluating stage dwell heuristics and calculating risk factor attributions..." size="lg" />
        </div>
      ) : (
        <>
          {/* 3. Summary Risk KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Breached Applications */}
            <div className="p-4 rounded-lg bg-synchro-container border border-synchro-rose/30 shadow-sm space-y-1">
              <div className="flex items-center justify-between text-xs font-mono text-synchro-textMuted">
                <span>BREACHED DOSSIERS</span>
                <AlertOctagon className="w-4 h-4 text-synchro-rose" />
              </div>
              <div className="text-2xl font-bold font-mono text-synchro-rose">
                {overviewStats?.applications_breached != null
                  ? Number(overviewStats.applications_breached).toLocaleString()
                  : '1,889'}
              </div>
              <p className="text-[11px] font-mono text-synchro-rose/80">
                Statutory deadline exceeded
              </p>
            </div>

            {/* At-Risk Applications */}
            <div className="p-4 rounded-lg bg-synchro-container border border-synchro-amber/30 shadow-sm space-y-1">
              <div className="flex items-center justify-between text-xs font-mono text-synchro-textMuted">
                <span>AT RISK OF BREACH</span>
                <AlertTriangle className="w-4 h-4 text-synchro-amber" />
              </div>
              <div className="text-2xl font-bold font-mono text-synchro-amber">
                {overviewStats?.applications_at_risk != null
                  ? Number(overviewStats.applications_at_risk).toLocaleString()
                  : '339'}
              </div>
              <p className="text-[11px] font-mono text-synchro-amber/80">
                Score ≥ 65 (Expedite priority)
              </p>
            </div>

            {/* SLA Adherence Rate */}
            <div className="p-4 rounded-lg bg-synchro-container border border-synchro-border shadow-sm space-y-1">
              <div className="flex items-center justify-between text-xs font-mono text-synchro-textMuted">
                <span>SLA ADHERENCE</span>
                <CheckCircle className="w-4 h-4 text-synchro-cyan" />
              </div>
              <div className="text-2xl font-bold font-mono text-synchro-cyan">
                {overviewStats?.sla_adherence_rate !== undefined ? `${overviewStats.sla_adherence_rate}%` : '39.9%'}
              </div>
              <p className="text-[11px] font-mono text-synchro-textDim">
                Statutory Target: {overviewStats?.target_adherence_rate ?? 98.5}%
              </p>
            </div>

            {/* Critical Pipeline Chokepoints */}
            <div className="p-4 rounded-lg bg-synchro-container border border-synchro-border shadow-sm space-y-1">
              <div className="flex items-center justify-between text-xs font-mono text-synchro-textMuted">
                <span>ACTIVE CHOKEPOINTS</span>
                <TrendingDown className="w-4 h-4 text-synchro-amber" />
              </div>
              <div className="text-2xl font-bold font-mono text-synchro-textMain">
                {chokepointsCount} / {pipeline.length}
              </div>
              <p className="text-[11px] font-mono text-synchro-textMuted">
                Workflow stages beyond SLA cap
              </p>
            </div>
          </div>

          {/* 4. Analytics Grid: Pipeline Dwell Latencies & Top At-Risk Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Pipeline Dwell Latency (5 Cols) */}
            <div className="lg:col-span-5 rounded-lg border border-synchro-border bg-synchro-container p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-synchro-border">
                <div className="flex items-center gap-2">
                  <Timer className="w-4 h-4 text-synchro-cyan" />
                  <h3 className="text-sm font-semibold text-synchro-textMain">
                    Pipeline Stage Dwell Latencies
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-synchro-textDim">Actual vs Cap (h)</span>
              </div>

              <div className="space-y-3">
                {pipeline.map((item) => {
                  const { stage, actual_hours = 0, cap_hours = 1, status = 'NOMINAL' } = item;
                  const ratio = cap_hours > 0 ? (actual_hours / cap_hours) * 100 : 0;
                  const isChokepoint = status === 'CRITICAL_CHOKEPOINT' || ratio > 100;
                  const isLag = status === 'SLIGHT_LAG' || (ratio >= 80 && !isChokepoint);

                  let barColor = 'bg-synchro-emerald';
                  if (isChokepoint) barColor = 'bg-synchro-rose';
                  else if (isLag) barColor = 'bg-synchro-amber';

                  return (
                    <div
                      key={stage}
                      className="p-3 rounded-lg border border-synchro-border bg-synchro-card space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="font-semibold text-synchro-textMain">{stage}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-synchro-textMuted">
                            <strong className="text-synchro-textMain">{actual_hours.toFixed(1)}h</strong> / {cap_hours.toFixed(1)}h
                          </span>
                          <StatusBadge status={status} label={status.replace(/_/g, ' ')} />
                        </div>
                      </div>

                      {/* Progress bar comparison */}
                      <div className="h-1.5 w-full bg-synchro-container rounded-full overflow-hidden">
                        <div
                          className={`h-full ${barColor} rounded-full transition-all duration-300`}
                          style={{ width: `${Math.min(100, Math.max(5, ratio))}%` }}
                          role="progressbar"
                          aria-valuenow={actual_hours}
                          aria-valuemin="0"
                          aria-valuemax={cap_hours}
                          aria-label={`${stage} latency ratio`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Top At-Risk Explainable Dossiers (7 Cols) */}
            <div className="lg:col-span-7 rounded-lg border border-synchro-border bg-synchro-container p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-synchro-border">
                <div className="flex items-center gap-2">
                  <AlertOctagon className="w-4 h-4 text-synchro-amber" />
                  <h3 className="text-sm font-semibold text-synchro-textMain">
                    Top At-Risk Explainable Dossiers
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-synchro-textDim">Click to Inspect Factors</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {explainableDossiers.map((dossier) => {
                  const isSelected = selectedDossier?.dossier_id === dossier.dossier_id;
                  const isBreached = dossier.severity === 'BREACHED' || (dossier.risk_score || 0) >= 85;

                  return (
                    <button
                      type="button"
                      key={dossier.dossier_id}
                      onClick={() => setSelectedDossier(dossier)}
                      className={`text-left rounded-lg p-3.5 border transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'border-synchro-cyan bg-synchro-elevated ring-1 ring-synchro-cyan'
                          : 'border-synchro-border bg-synchro-card hover:border-synchro-borderLight hover:bg-synchro-elevated'
                      }`}
                      aria-label={`Select dossier ${dossier.dossier_id} for factor analysis`}
                      aria-pressed={isSelected}
                    >
                      <div className="space-y-1.5 w-full">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-xs text-synchro-cyan">
                            {dossier.dossier_id}
                          </span>
                          <span
                            className={`font-mono text-xs font-bold px-1.5 py-0.5 rounded border ${
                              isBreached
                                ? 'bg-synchro-rose/15 text-synchro-rose border-synchro-rose/30'
                                : 'bg-synchro-amber/15 text-synchro-amber border-synchro-amber/30'
                            }`}
                          >
                            {dossier.risk_score}/100
                          </span>
                        </div>

                        <div className="text-xs font-sans font-medium text-synchro-textMain line-clamp-1" title={dossier.service_name}>
                          {dossier.service_name}
                        </div>

                        <div className="flex items-center justify-between text-[10px] font-mono text-synchro-textMuted">
                          <StatusBadge status={dossier.severity} label={dossier.severity} />
                          <span className="text-synchro-rose truncate max-w-[130px]">
                            {dossier.overdue_margin}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-synchro-border/50 text-[10px] font-mono text-synchro-cyan flex items-center justify-between w-full">
                        <span className="truncate pr-1 font-semibold">{dossier.action_type}</span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 5. Detailed Risk Factor Explainability Panel */}
          <div id="sla-factor-detail-panel">
            <ExplainableDossierDetail
              dossier={selectedDossier}
              onOpenDossier={handleOpenDossierModal}
              onClearSelection={() => setSelectedDossier(null)}
            />
          </div>

          {/* 6. Deterministic SLA Formula & Non-ML Disclosure */}
          <SlaRiskFormulaCard modelInfo={modelInfo} />

          {/* 7. Comprehensive At-Risk Applications Table */}
          <AtRiskApplicationsTable
            onSelectDossier={handleSelectFromTable}
            onOpenDossierModal={handleOpenDossierModal}
            selectedDossierId={selectedDossier?.dossier_id}
          />
        </>
      )}

      {/* 8. Integrated Full Application Dossier Modal */}
      {isDossierModalOpen && (
        <ApplicationDossierModal
          applicationId={activeDossierId}
          isOpen={isDossierModalOpen}
          onClose={() => {
            setIsDossierModalOpen(false);
            setActiveDossierId(null);
          }}
          onExpedited={() => {
            loadSlaData();
          }}
        />
      )}
    </div>
  );
}
