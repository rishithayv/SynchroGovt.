import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  Server,
  Cpu,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  HardDrive,
  Layers,
  Thermometer,
  Zap,
} from 'lucide-react';
import Button from '../common/Button';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorBanner from '../common/ErrorBanner';
import EmptyState from '../common/EmptyState';
import SyntheticEnvBanner from '../overview/SyntheticEnvBanner';
import SubsystemTelemetryCards from './SubsystemTelemetryCards';
import FaultInjectionTerminal from './FaultInjectionTerminal';
import IncidentTelemetryLog from './IncidentTelemetryLog';
import { getHealthTelemetry } from '../../api';

/**
 * SystemHealthPage: Complete Increment 8 System Health & Fault Injection Terminal.
 * Maps real local gateway and SQLite WAL metrics, simulated infrastructure profiles,
 * safe fault injection testing, and verified self-healing MTTR incidents.
 */
export default function SystemHealthPage({ className = '' }) {
  const [telemetry, setTelemetry] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastPolled, setLastPolled] = useState(null);

  // Fetch telemetry from API
  const fetchTelemetry = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getHealthTelemetry();
      setTelemetry(data);
      setLastPolled(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err) {
      setError(err.message || 'Failed to retrieve system health telemetry.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTelemetry();
  }, [fetchTelemetry]);

  // Handle synthetic fault injection callback
  const handleFaultInjected = async () => {
    // Re-fetch telemetry to immediately show the new incident in the log
    await fetchTelemetry();
  };

  return (
    <div className={`space-y-6 ${className}`} role="region" aria-label="System Health and Fault Injection Terminal">
      {/* 1. Synthetic Environment Disclaimer */}
      <SyntheticEnvBanner />

      {/* 2. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-synchro-border gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded bg-synchro-card text-synchro-cyan border border-synchro-border">
            <Server className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-sans tracking-tight text-synchro-textMain">
              System Health & Self-Healing Terminal
            </h1>
            <p className="text-xs text-synchro-textMuted font-mono">
              Live node diagnostics, subsystem latencies, chaos testing, and incident audit log
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {lastPolled && (
            <span className="text-[11px] font-mono text-synchro-textDim hidden sm:inline">
              POLLED: {lastPolled}
            </span>
          )}
          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            isLoading={isLoading}
            onClick={fetchTelemetry}
            aria-label="Refresh node health telemetry"
          >
            Poll Node Diagnostics
          </Button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <ErrorBanner
          message={error}
          onRetry={fetchTelemetry}
        />
      )}

      {/* Loading state */}
      {isLoading && !telemetry ? (
        <div className="p-12 rounded-lg border border-synchro-border bg-synchro-container">
          <LoadingSpinner label="Polling node telemetry and subsystem health..." size="lg" />
        </div>
      ) : !telemetry ? (
        <EmptyState
          icon={Activity}
          title="Telemetry Data Unavailable"
          description="Local health telemetry node is currently offline or unreachable."
          actionLabel="Retry Probe"
          onAction={fetchTelemetry}
        />
      ) : (
        <>
          {/* 3. Node Overview Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 font-mono">
            {/* Availability */}
            <div className="p-4 rounded-lg bg-synchro-container border border-synchro-border space-y-1">
              <div className="flex items-center justify-between text-xs text-synchro-textMuted">
                <span>AVAILABILITY</span>
                <CheckCircle2 className="w-4 h-4 text-synchro-emerald" />
              </div>
              <div className="text-2xl font-bold text-synchro-emerald">
                {telemetry.overall_availability != null ? `${telemetry.overall_availability}%` : '99.94%'}
              </div>
              <p className="text-[11px] text-synchro-textDim">
                SLA Target: {telemetry.sla_target ?? 99.9}%
              </p>
            </div>

            {/* Node ID & Thermals */}
            <div className="p-4 rounded-lg bg-synchro-container border border-synchro-border space-y-1">
              <div className="flex items-center justify-between text-xs text-synchro-textMuted">
                <span>NODE PROFILE</span>
                <Thermometer className="w-4 h-4 text-synchro-cyan" />
              </div>
              <div className="text-2xl font-bold text-synchro-cyan">
                {telemetry.node_id || 'DEL-PROD-01'}
              </div>
              <p className="text-[11px] text-synchro-emerald">
                Thermals: {telemetry.thermals || 'NOMINAL'}
              </p>
            </div>

            {/* Host Threads */}
            <div className="p-4 rounded-lg bg-synchro-container border border-synchro-border space-y-1">
              <div className="flex items-center justify-between text-xs text-synchro-textMuted">
                <span>HOST THREADS</span>
                <Cpu className="w-4 h-4 text-synchro-cyan" />
              </div>
              <div className="text-2xl font-bold text-synchro-textMain">
                {telemetry.active_host_threads ?? 16} Cores
              </div>
              <p className="text-[11px] text-synchro-textDim truncate" title={telemetry.hardware_profile}>
                {telemetry.hardware_profile?.split('(')[0] || 'Local Silicon'}
              </p>
            </div>

            {/* Container Overhead Memory */}
            <div className="p-4 rounded-lg bg-synchro-container border border-synchro-border space-y-1">
              <div className="flex items-center justify-between text-xs text-synchro-textMuted">
                <span>MEMORY RSS</span>
                <HardDrive className="w-4 h-4 text-synchro-amber" />
              </div>
              <div className="text-2xl font-bold text-synchro-textMain">
                {telemetry.container_overhead_rss_mb ?? 618} MB
              </div>
              <p className="text-[11px] text-synchro-textDim">
                Environment: {telemetry.environment_type || 'LOCAL_DEMO'}
              </p>
            </div>
          </div>

          {/* 4. Subsystem Telemetry Cards (Real vs Simulated) */}
          <SubsystemTelemetryCards services={telemetry.services} />

          {/* 5. Safe Synthetic Fault Injection Terminal */}
          <FaultInjectionTerminal onFaultInjected={handleFaultInjected} />

          {/* 6. Incident Telemetry & Self-Healing Log */}
          <IncidentTelemetryLog incidents={telemetry.recent_incidents} />
        </>
      )}
    </div>
  );
}
