import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, LayoutDashboard, Clock } from 'lucide-react';
import SyntheticEnvBanner from './SyntheticEnvBanner';
import KpiOverviewSection from './KpiOverviewSection';
import DepartmentWorkloadSection from './DepartmentWorkloadSection';
import SlaRiskSection from './SlaRiskSection';
import SystemTelemetrySection from './SystemTelemetrySection';
import RecentAuditSection from './RecentAuditSection';
import Button from '../common/Button';
import {
  getOverviewStats,
  getDepartmentWorkload,
  getSlaIntelligence,
  getHealthTelemetry,
  getAuditLogs,
} from '../../api';

/**
 * OverviewDashboard: Central government operations command-center dashboard.
 * Coordinates independent data sections with isolated loading, empty, and retry states.
 */
export default function OverviewDashboard({ className = '' }) {
  // Independent section states
  const [statsState, setStatsState] = useState({ data: null, isLoading: true, error: null });
  const [deptState, setDeptState] = useState({ data: [], isLoading: true, error: null });
  const [slaState, setSlaState] = useState({ data: null, isLoading: true, error: null });
  const [telemetryState, setTelemetryState] = useState({ data: null, isLoading: true, error: null });
  const [auditState, setAuditState] = useState({ data: null, isLoading: true, error: null });

  // Global refresh & timestamp
  const [isRefreshingAll, setIsRefreshingAll] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(null);

  // 1. Fetch Stats
  const fetchStats = useCallback(async () => {
    setStatsState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await getOverviewStats();
      setStatsState({ data, isLoading: false, error: null });
    } catch (err) {
      setStatsState({ data: null, isLoading: false, error: err.message || 'Failed to fetch KPI stats' });
    }
  }, []);

  // 2. Fetch Departments
  const fetchDepartments = useCallback(async () => {
    setDeptState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await getDepartmentWorkload();
      setDeptState({ data: data || [], isLoading: false, error: null });
    } catch (err) {
      setDeptState({ data: [], isLoading: false, error: err.message || 'Failed to fetch department workloads' });
    }
  }, []);

  // 3. Fetch SLA Intelligence
  const fetchSla = useCallback(async () => {
    setSlaState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await getSlaIntelligence();
      setSlaState({ data, isLoading: false, error: null });
    } catch (err) {
      setSlaState({ data: null, isLoading: false, error: err.message || 'Failed to fetch SLA intelligence' });
    }
  }, []);

  // 4. Fetch Telemetry
  const fetchTelemetry = useCallback(async () => {
    setTelemetryState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await getHealthTelemetry();
      setTelemetryState({ data, isLoading: false, error: null });
    } catch (err) {
      setTelemetryState({ data: null, isLoading: false, error: err.message || 'Failed to fetch node telemetry' });
    }
  }, []);

  // 5. Fetch Audit
  const fetchAudit = useCallback(async () => {
    setAuditState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await getAuditLogs({ limit: 6 });
      setAuditState({ data, isLoading: false, error: null });
    } catch (err) {
      setAuditState({ data: null, isLoading: false, error: err.message || 'Failed to fetch audit ledger' });
    }
  }, []);

  // Refresh All in parallel
  const refreshAll = useCallback(async () => {
    setIsRefreshingAll(true);
    await Promise.allSettled([
      fetchStats(),
      fetchDepartments(),
      fetchSla(),
      fetchTelemetry(),
      fetchAudit(),
    ]);
    const now = new Date();
    setLastRefreshed(now.toLocaleTimeString());
    setIsRefreshingAll(false);
  }, [fetchStats, fetchDepartments, fetchSla, fetchTelemetry, fetchAudit]);

  // Initial load
  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  return (
    <div className={`space-y-6 ${className}`} role="region" aria-label="Operations Overview Dashboard">
      {/* 1. Mandatory Synthetic Environment Banner */}
      <SyntheticEnvBanner />

      {/* 2. Dashboard Action Bar with Title, Last Refreshed, and Global Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-synchro-border gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded bg-synchro-card text-synchro-cyan border border-synchro-border">
            <LayoutDashboard className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-sans tracking-tight text-synchro-textMain">
              State Operations Command Center
            </h1>
            <p className="text-xs text-synchro-textMuted font-mono">
              Live statutory telemetry, queue capacities, and deterministic risk across 4 civic departments
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {lastRefreshed && (
            <div className="flex items-center gap-1.5 text-xs font-mono text-synchro-textDim">
              <Clock className="w-3.5 h-3.5 text-synchro-textMuted" aria-hidden="true" />
              <span>Last Refreshed:</span>
              <span className="text-synchro-textMain font-medium">{lastRefreshed}</span>
            </div>
          )}

          <Button
            variant="primary"
            size="sm"
            onClick={refreshAll}
            isLoading={isRefreshingAll}
            icon={RefreshCw}
            aria-label="Refresh all dashboard data"
          >
            Refresh All
          </Button>
        </div>
      </div>

      {/* 3. Section 1: Platform KPIs */}
      <KpiOverviewSection
        stats={statsState.data}
        isLoading={statsState.isLoading}
        error={statsState.error}
        onRetry={fetchStats}
      />

      {/* 4. Section 2: Department Workload & Bottleneck Stages */}
      <DepartmentWorkloadSection
        departments={deptState.data}
        isLoading={deptState.isLoading}
        error={deptState.error}
        onRetry={fetchDepartments}
      />

      {/* 5. Section 3: SLA Risk Intelligence & Bottlenecks */}
      <SlaRiskSection
        slaData={slaState.data}
        isLoading={slaState.isLoading}
        error={slaState.error}
        onRetry={fetchSla}
      />

      {/* 6. Section 4: System Telemetry & Self-Healing Incidents */}
      <SystemTelemetrySection
        telemetry={telemetryState.data}
        isLoading={telemetryState.isLoading}
        error={telemetryState.error}
        onRetry={fetchTelemetry}
      />

      {/* 7. Section 5: Recent Cryptographic Audit Activity */}
      <RecentAuditSection
        auditData={auditState.data}
        isLoading={auditState.isLoading}
        error={auditState.error}
        onRetry={fetchAudit}
      />
    </div>
  );
}
