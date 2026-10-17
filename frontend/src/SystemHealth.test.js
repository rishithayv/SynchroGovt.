import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import SystemHealthPage from './components/health/SystemHealthPage';
import SyntheticFaultModal from './components/health/SyntheticFaultModal';
import * as api from './api';

// Mock API client
jest.mock('./api', () => ({
  getHealthTelemetry: jest.fn(),
  triggerSyntheticFault: jest.fn(),
}));

const mockTelemetryData = {
  node_id: 'DEL-PROD-01',
  hardware_profile: 'Apple M4 Silicon (16GB Unified) [Simulated Telemetry Profile]',
  environment_type: 'SYNTHETIC_LOCAL_DEMO',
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
      read_latency_ms: 0.204,
      deadlocks: 0,
    },
    workers: {
      name: 'Workflow Worker Pods',
      status: 'HEALTHY',
      active_pods: 3,
      recovering: 0,
    },
    heuristics: {
      name: 'Rule Evaluation & ML',
      status: 'HEALTHY',
      evals_per_sec: 120,
      accuracy_audit: 100,
    },
  },
  recent_incidents: [
    {
      incident_id: 'INC-4092',
      severity: 'HIGH',
      detected_anomaly: 'Revenue queue worker thread deadlock detected',
      remedy: 'Automated container restart & task lease requeue (SIGTERM issued)',
      mttr: '8.4s',
      status: 'RESOLVED',
      timestamp: '14 May 08:30',
    },
    {
      incident_id: 'INC-4094',
      severity: 'LOW',
      detected_anomaly: 'Minor WAL checkpoint sync latency jitter (>15ms)',
      remedy: 'Checkpoint cycle flushed to disk safely with synchronous PRAGMA',
      mttr: '2.3s',
      status: 'RESOLVED',
      timestamp: '13 May 22:00',
    },
  ],
};

const mockFaultResponse = {
  success: true,
  fault_type: 'WORKER_THREAD_DEADLOCK',
  status: 'INJECTED_FOR_DEMO',
  affected_service: 'Workflow Worker Pods',
  incident_id: 'INC-SIM-998811',
  recovery_eta_seconds: 8.4,
  message: 'Simulated deadlock triggered in isolated test worker. Self-healing loop active (8.4s MTTR).',
};

describe('SystemHealthPage Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.getHealthTelemetry.mockResolvedValue(mockTelemetryData);
    api.triggerSyntheticFault.mockResolvedValue(mockFaultResponse);
  });

  test('renders page title, synthetic environment banner, and availability metrics', async () => {
    render(<SystemHealthPage />);

    expect(screen.getByRole('heading', { name: /System Health & Self-Healing Terminal/i })).toBeInTheDocument();
    expect(screen.getByText(/Synthetic Demo Environment/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('99.94%')).toBeInTheDocument();
      expect(screen.getByText('DEL-PROD-01')).toBeInTheDocument();
      expect(screen.getByText('16 Cores')).toBeInTheDocument();
      expect(screen.getByText('618 MB')).toBeInTheDocument();
    });
  });

  test('renders subsystem cards with clear real vs simulated metrics distinction', async () => {
    render(<SystemHealthPage />);

    await waitFor(() => {
      expect(screen.getByText('FastAPI Core Gateway')).toBeInTheDocument();
      expect(screen.getByText('SQLite WAL Persistence')).toBeInTheDocument();
      expect(screen.getByText('Workflow Worker Pods')).toBeInTheDocument();
      expect(screen.getByText('Rule Evaluation & ML')).toBeInTheDocument();
    });

    // Real vs Simulated badge distinction
    expect(screen.getByText(/● Real Local Gateway Metric/i)).toBeInTheDocument();
    expect(screen.getByText(/● Real SQLite WAL Metric/i)).toBeInTheDocument();
    expect(screen.getByText(/◌ Simulated Worker Profile/i)).toBeInTheDocument();
    expect(screen.getByText(/◌ Simulated Rule Profile/i)).toBeInTheDocument();

    // Latency metrics
    expect(screen.getByText('24.2 ms')).toBeInTheDocument();
    expect(screen.getByText('0.204 ms')).toBeInTheDocument();
  });

  test('renders incident resolution log with MTTR and self-healing remedy details', async () => {
    render(<SystemHealthPage />);

    await waitFor(() => {
      expect(screen.getByText('INC-4092')).toBeInTheDocument();
      expect(screen.getByText('INC-4094')).toBeInTheDocument();
    });

    expect(screen.getByText(/Revenue queue worker thread deadlock detected/i)).toBeInTheDocument();
    expect(screen.getByText(/Automated container restart & task lease requeue/i)).toBeInTheDocument();
    expect(screen.getByText('8.4s')).toBeInTheDocument();
    expect(screen.getByText('2.3s')).toBeInTheDocument();
  });

  test('opens synthetic fault injection modal and requires explicit confirmation', async () => {
    render(<SystemHealthPage />);

    await waitFor(() => {
      expect(screen.getByText('DEL-PROD-01')).toBeInTheDocument();
    });

    const triggerBtn = screen.getByRole('button', { name: /Open synthetic fault trigger modal/i });
    fireEvent.click(triggerBtn);

    // Verify modal opened
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/MANDATORY SYNTHETIC DEMO SAFEGUARD/i)).toBeInTheDocument();

    // Action button must be disabled before confirmation
    const injectBtn = screen.getByRole('button', { name: /Trigger Synthetic Fault/i });
    expect(injectBtn).toBeDisabled();

    // Check confirmation checkbox
    const confirmCheckbox = screen.getByLabelText(/Confirm intentional fault injection/i);
    fireEvent.click(confirmCheckbox);

    // Action button should now be enabled
    expect(injectBtn).not.toBeDisabled();
  });

  test('executes synthetic fault injection, displays confirmation, and refreshes telemetry', async () => {
    render(<SystemHealthPage />);

    await waitFor(() => {
      expect(screen.getByText('DEL-PROD-01')).toBeInTheDocument();
    });

    const triggerBtn = screen.getByRole('button', { name: /Open synthetic fault trigger modal/i });
    fireEvent.click(triggerBtn);

    // Confirm and execute injection
    const confirmCheckbox = screen.getByLabelText(/Confirm intentional fault injection/i);
    fireEvent.click(confirmCheckbox);

    const injectBtn = screen.getByRole('button', { name: /Trigger Synthetic Fault/i });
    fireEvent.click(injectBtn);

    await waitFor(() => {
      expect(api.triggerSyntheticFault).toHaveBeenCalledWith('WORKER_THREAD_DEADLOCK');
      expect(screen.getByText(/Fault Injected & Confirmed by API/i)).toBeInTheDocument();
      expect(screen.getByText('INC-SIM-998811')).toBeInTheDocument();
      expect(screen.getByText(/8\.4s \(Self-Healing\)/i)).toBeInTheDocument();
    });

    // Telemetry should be re-fetched after fault injection
    expect(api.getHealthTelemetry).toHaveBeenCalledTimes(2);
  });

  test('prevents duplicate submissions while fault injection request is pending', async () => {
    // Delay resolution to test pending state
    let resolveFault;
    const pendingPromise = new Promise((resolve) => {
      resolveFault = resolve;
    });
    api.triggerSyntheticFault.mockReturnValueOnce(pendingPromise);

    render(
      <SyntheticFaultModal
        isOpen={true}
        onClose={() => {}}
        onFaultInjected={() => {}}
      />
    );

    const confirmCheckbox = screen.getByLabelText(/Confirm intentional fault injection/i);
    fireEvent.click(confirmCheckbox);

    const injectBtn = screen.getByRole('button', { name: /Trigger Synthetic Fault/i });
    fireEvent.click(injectBtn);

    // Button should be disabled during flight
    expect(injectBtn).toBeDisabled();
    expect(api.triggerSyntheticFault).toHaveBeenCalledTimes(1);

    // Secondary clicks should not trigger duplicate calls
    fireEvent.click(injectBtn);
    expect(api.triggerSyntheticFault).toHaveBeenCalledTimes(1);

    // Resolve promise
    await act(async () => {
      resolveFault(mockFaultResponse);
    });
  });

  test('handles API errors with ErrorBanner and retry action', async () => {
    api.getHealthTelemetry.mockRejectedValueOnce(new Error('Gateway Timeout connecting to Node DEL-PROD-01'));

    render(<SystemHealthPage />);

    await waitFor(() => {
      expect(screen.getByText(/Gateway Timeout connecting to Node DEL-PROD-01/i)).toBeInTheDocument();
    });

    // Retry
    api.getHealthTelemetry.mockResolvedValueOnce(mockTelemetryData);
    const retryBtn = screen.getByRole('button', { name: /^Retry$/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByText('DEL-PROD-01')).toBeInTheDocument();
    });
  });

  test('handles missing or partial telemetry data without crash', async () => {
    api.getHealthTelemetry.mockResolvedValueOnce({
      node_id: 'FALLBACK-NODE',
      services: {},
      recent_incidents: [],
    });

    render(<SystemHealthPage />);

    await waitFor(() => {
      expect(screen.getByText('FALLBACK-NODE')).toBeInTheDocument();
      expect(screen.getByText('FastAPI Core Gateway')).toBeInTheDocument();
      expect(screen.getByText(/Zero Unresolved Incidents/i)).toBeInTheDocument();
    });
  });
});
