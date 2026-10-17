import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import OverviewDashboard from './components/overview/OverviewDashboard';
import * as api from './api';

// Mock all api functions
jest.mock('./api', () => ({
  getOverviewStats: jest.fn(),
  getDepartmentWorkload: jest.fn(),
  getSlaIntelligence: jest.fn(),
  getHealthTelemetry: jest.fn(),
  getAuditLogs: jest.fn(),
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
  {
    department_id: 'URB',
    name: 'Urban Planning',
    active_dossiers: 310,
    capacity_limit: 800,
    utilization_pct: 39,
    status: 'nominal',
    slowest_stage: 'DOCUMENT_VALIDATION',
  },
];

const mockSla = {
  model_info: {
    spec: 'Statutory-Heuristic-v2',
  },
  pipeline_dwell_latency: [
    {
      stage: '01. INGESTION',
      actual_hours: 0.4,
      cap_hours: 2.0,
      status: 'NOMINAL',
    },
    {
      stage: '03. REV_VERIFY',
      actual_hours: 28.5,
      cap_hours: 24.0,
      status: 'CRITICAL_CHOKEPOINT',
    },
  ],
  explainable_dossiers: [
    {
      dossier_id: 'APP-1001',
      risk_score: 88,
      severity: 'BREACHED',
      overdue_margin: '+4.5h BEYOND SLA',
      service_name: 'INCOME_CERTIFICATE',
      factors: [{ factor: 'Stage Dwell Overdue', penalty: 45 }],
      recommended_action: 'Auto-expedite queue immediately',
      action_type: 'AUTO_EXPEDITE',
    },
  ],
};

const mockTelemetry = {
  node_id: 'DEL-PROD-01',
  overall_availability: 99.94,
  sla_target: 99.9,
  active_host_threads: 16,
  container_overhead_rss_mb: 618,
  thermals: 'NOMINAL',
  services: {
    gateway: {
      name: 'FastAPI Core Gateway',
      status: 'HEALTHY',
      p95_latency_ms: 24.2,
      error_rate: 0.01,
    },
    database: {
      name: 'SQLite WAL Persistence',
      status: 'HEALTHY',
      read_latency_ms: 0.45,
      deadlocks: 0,
    },
  },
  recent_incidents: [
    {
      incident_id: 'INC-701',
      severity: 'WARNING',
      detected_anomaly: 'WAL sync latency spike (12ms)',
      remedy: 'WAL checkpoint flushed; connection pool recycled',
      mttr: '1.2s',
      status: 'RESOLVED',
      timestamp: '17 Oct 14:00',
    },
  ],
};

const mockAudit = {
  total_records: 1420,
  ledger_chain_root: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  consensus_engine: 'SHA-256 Chained SQLite (Local Mode)',
  is_chain_valid: true,
  page: 1,
  limit: 6,
  items: [
    {
      id: 'AUD-0099',
      timestamp: '17 Oct 14:02:11',
      actor_entity: 'OFFICER_PATEL',
      actor_category: 'OFFICER',
      event_type: 'APPLICATION_SUBMITTED',
      target_node: 'NODE-01',
      status: 'SUCCESS',
      sha256: '8f4a3c1092bba40192e10a2f',
      payload: {},
    },
  ],
};

describe('OverviewDashboard Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.getOverviewStats.mockResolvedValue(mockStats);
    api.getDepartmentWorkload.mockResolvedValue(mockDepts);
    api.getSlaIntelligence.mockResolvedValue(mockSla);
    api.getHealthTelemetry.mockResolvedValue(mockTelemetry);
    api.getAuditLogs.mockResolvedValue(mockAudit);
  });

  test('renders all 5 operational sections from representative API responses', async () => {
    render(<OverviewDashboard />);

    // 1. Synthetic disclaimer banner
    expect(screen.getByText(/Synthetic Demo Environment/i)).toBeInTheDocument();
    expect(screen.getByText(/Zero PII Recorded/i)).toBeInTheDocument();

    // 2. Platform KPIs
    await waitFor(() => {
      expect(screen.getByText('3,142')).toBeInTheDocument();
      expect(screen.getByText('+8.4%')).toBeInTheDocument();
      expect(screen.getByText('1,028')).toBeInTheDocument();
      expect(screen.getByText('99.1%')).toBeInTheDocument();
    });

    // 3. Department Workload
    expect(screen.getByText('Revenue & Land Administration')).toBeInTheDocument();
    expect(screen.getByText('Urban Planning')).toBeInTheDocument();

    // 4. SLA Intelligence & Bottlenecks
    expect(screen.getByText('01. INGESTION')).toBeInTheDocument();
    expect(screen.getByText('APP-1001')).toBeInTheDocument();
    expect(screen.getByText('+4.5h BEYOND SLA')).toBeInTheDocument();

    // 5. System Telemetry & Incidents
    expect(screen.getByText('FastAPI Core Gateway')).toBeInTheDocument();
    expect(screen.getByText('INC-701')).toBeInTheDocument();

    // 6. Audit Ledger
    expect(screen.getByText('SHA-256 CHAIN INTACT')).toBeInTheDocument();
    expect(screen.getByText('AUD-0099')).toBeInTheDocument();
  });

  test('handles section-level errors and supports independent retry', async () => {
    api.getOverviewStats.mockRejectedValueOnce(new Error('Database lock error'));

    render(<OverviewDashboard />);

    await waitFor(() => {
      expect(screen.getByText(/Database lock error/i)).toBeInTheDocument();
    });

    // Verify other sections still rendered successfully despite KPI section error
    expect(screen.getByText('Revenue & Land Administration')).toBeInTheDocument();

    // Now mock recovery on retry
    api.getOverviewStats.mockResolvedValueOnce(mockStats);

    const retryButtons = screen.getAllByRole('button', { name: /retry/i });
    fireEvent.click(retryButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('3,142')).toBeInTheDocument();
    });
  });

  test('handles empty datasets gracefully with informative empty states', async () => {
    api.getDepartmentWorkload.mockResolvedValueOnce([]);
    api.getAuditLogs.mockResolvedValueOnce({ items: [], total_records: 0, is_chain_valid: true });

    render(<OverviewDashboard />);

    await waitFor(() => {
      expect(screen.getByText(/No Department Workload Records/i)).toBeInTheDocument();
      expect(screen.getByText(/No Audit Records Available/i)).toBeInTheDocument();
    });
  });

  test('handles missing or null optional fields without crashing', async () => {
    api.getOverviewStats.mockResolvedValueOnce({
      total_applications: 0,
      // optional fields omitted or null
    });
    api.getHealthTelemetry.mockResolvedValueOnce({
      node_id: 'NODE-SPARE',
      services: {},
      recent_incidents: [],
    });

    render(<OverviewDashboard />);

    await waitFor(() => {
      expect(screen.getByText('NODE-SPARE', { exact: false })).toBeInTheDocument();
      expect(screen.getByText(/Zero Incidents Detected/i)).toBeInTheDocument();
    });
  });

  test('global Refresh All button re-triggers all 5 API endpoints', async () => {
    render(<OverviewDashboard />);

    await waitFor(() => {
      expect(screen.getByText('3,142')).toBeInTheDocument();
    });

    expect(api.getOverviewStats).toHaveBeenCalledTimes(1);
    expect(api.getDepartmentWorkload).toHaveBeenCalledTimes(1);

    const refreshAllButton = screen.getByRole('button', { name: /refresh all/i });
    fireEvent.click(refreshAllButton);

    await waitFor(() => {
      expect(api.getOverviewStats).toHaveBeenCalledTimes(2);
      expect(api.getDepartmentWorkload).toHaveBeenCalledTimes(2);
      expect(api.getSlaIntelligence).toHaveBeenCalledTimes(2);
      expect(api.getHealthTelemetry).toHaveBeenCalledTimes(2);
      expect(api.getAuditLogs).toHaveBeenCalledTimes(2);
    });
  });

  test('includes accessible attributes on key controls and indicators', async () => {
    render(<OverviewDashboard />);

    await waitFor(() => {
      expect(screen.getByRole('region', { name: /Operations Overview Dashboard/i })).toBeInTheDocument();
    });

    const progressBars = screen.getAllByRole('progressbar');
    expect(progressBars.length).toBeGreaterThan(0);
    progressBars.forEach((bar) => {
      expect(bar).toHaveAttribute('aria-valuenow');
      expect(bar).toHaveAttribute('aria-valuemin');
      expect(bar).toHaveAttribute('aria-valuemax');
    });

    const refreshButton = screen.getByRole('button', { name: /refresh all/i });
    expect(refreshButton).toHaveAttribute('aria-label', 'Refresh all dashboard data');
  });
});
