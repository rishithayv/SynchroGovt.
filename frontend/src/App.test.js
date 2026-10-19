import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';
import * as api from './api';

// Mock API client methods
jest.mock('./api', () => ({
  getHealthTelemetry: jest.fn(),
  getOverviewStats: jest.fn(),
  getDepartmentWorkload: jest.fn(),
  getSlaIntelligence: jest.fn(),
  getAuditLogs: jest.fn(),
  simulateCitizenSubmission: jest.fn(),
  apiClient: { defaults: { baseURL: 'http://localhost:8000/api/v1' } },
}));

const mockStats = {
  total_applications: 3142,
  total_growth_pct: '+8.4%',
  pending_pipeline: 1028,
  pending_capacity_pct: 20.0,
  applications_at_risk: 114,
  applications_breached: 28,
  sla_adherence_rate: 99.1,
  target_adherence_rate: 98.5,
  active_host: 'Apple M4 Localhost',
  worker_threads_active: 32,
  node_status: 'CONVERGED (0 lag)',
};

const mockDepts = [
  {
    department_id: 'REV',
    name: 'Revenue & Land Administration',
    active_dossiers: 420,
    capacity_limit: 1500,
    utilization_pct: 28,
    status: 'nominal',
    slowest_stage: 'REVENUE_VERIFICATION',
  },
];

const mockSla = {
  average_processing_days: 3.4,
  target_sla_days: 7.0,
  bottleneck_stage: 'REVENUE_VERIFICATION',
  historical_variance_pct: 4.2,
  at_risk_applications: [],
};

const mockAudit = {
  total_records: 1420,
  ledger_chain_root: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  consensus_engine: 'SHA-256 Chained SQLite (Local Mode)',
  is_chain_valid: true,
  page: 1,
  limit: 6,
  items: [],
};

const mockTelemetryHealthy = {
  node_id: 'DEL-PROD-01',
  overall_availability: 99.94,
  sla_target: 99.9,
  active_host_threads: 16,
  container_overhead_rss_mb: 618,
  thermals: 'NOMINAL',
  services: {
    gateway: { name: 'FastAPI Core Gateway', status: 'HEALTHY' },
    database: { name: 'SQLite WAL Persistence', status: 'HEALTHY' },
    workers: { name: 'Workflow Worker Pods', status: 'HEALTHY' },
    heuristics: { name: 'Rule Evaluation & ML', status: 'HEALTHY' },
  },
  recent_incidents: [],
};

describe('App Node Status Telemetry Evaluation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.getOverviewStats.mockResolvedValue(mockStats);
    api.getDepartmentWorkload.mockResolvedValue(mockDepts);
    api.getSlaIntelligence.mockResolvedValue(mockSla);
    api.getAuditLogs.mockResolvedValue(mockAudit);
  });

  test('All services healthy evaluates to NODE SYNCED', async () => {
    api.getHealthTelemetry.mockResolvedValue(mockTelemetryHealthy);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('NODE SYNCED')).toBeInTheDocument();
    });
  });

  test('One service degraded evaluates to NODE DEGRADED', async () => {
    api.getHealthTelemetry.mockResolvedValue({
      ...mockTelemetryHealthy,
      services: {
        ...mockTelemetryHealthy.services,
        database: { name: 'SQLite WAL Persistence', status: 'DEGRADED' },
      },
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('NODE DEGRADED')).toBeInTheDocument();
    });
  });

  test('Empty services map evaluates to NODE DEGRADED', async () => {
    api.getHealthTelemetry.mockResolvedValue({
      ...mockTelemetryHealthy,
      services: {},
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('NODE DEGRADED')).toBeInTheDocument();
    });
  });

  test('Missing services field evaluates to NODE DEGRADED', async () => {
    api.getHealthTelemetry.mockResolvedValue({
      node_id: 'DEL-PROD-01',
      overall_availability: 99.94,
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('NODE DEGRADED')).toBeInTheDocument();
    });
  });

  test('API request failure evaluates to NODE OFFLINE', async () => {
    api.getHealthTelemetry.mockRejectedValue(new Error('Failed to connect to SynchroGov node.'));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('NODE OFFLINE')).toBeInTheDocument();
    });
  });
});
