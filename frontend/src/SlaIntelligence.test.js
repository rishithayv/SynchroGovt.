import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import SlaIntelligencePage from './components/sla/SlaIntelligencePage';
import * as api from './api';

// Mock API client
jest.mock('./api', () => ({
  getSlaIntelligence: jest.fn(),
  getOverviewStats: jest.fn(),
  getApplications: jest.fn(),
  getApplicationDossier: jest.fn(),
  expediteApplication: jest.fn(),
}));

const mockSlaIntelligenceData = {
  model_info: {
    type: 'SIMULATED_RULE_BASED_RISK_ENGINE',
    spec: 'Statutory-Heuristic-v2',
    fastapi_scikit_ready: true,
  },
  pipeline_dwell_latency: [
    {
      stage: '01. INGESTION',
      actual_hours: 3.1,
      cap_hours: 2.0,
      status: 'CRITICAL_CHOKEPOINT',
    },
    {
      stage: '02. DOC_VALID',
      actual_hours: 3.9,
      cap_hours: 8.0,
      status: 'NOMINAL',
    },
    {
      stage: '03. REV_VERIFY',
      actual_hours: 5.3,
      cap_hours: 24.0,
      status: 'NOMINAL',
    },
    {
      stage: '04. APPROVAL',
      actual_hours: 5.3,
      cap_hours: 12.0,
      status: 'NOMINAL',
    },
    {
      stage: '05. CERT_GEN',
      actual_hours: 5.0,
      cap_hours: 2.0,
      status: 'CRITICAL_CHOKEPOINT',
    },
    {
      stage: '06. COMPLETED',
      actual_hours: 8.5,
      cap_hours: 0.5,
      status: 'CRITICAL_CHOKEPOINT',
    },
  ],
  explainable_dossiers: [
    {
      dossier_id: 'SG-2025-2899',
      risk_score: 100,
      severity: 'BREACHED',
      overdue_margin: '+1.2h BEYOND SLA',
      service_name: 'Senior Citizen Pension Disbursement',
      factors: [
        {
          factor: 'Stage dwell time exceeded statutory cap (9.2h vs 8.0h limit)',
          penalty: 57.3,
        },
        {
          factor: 'Assigned desk load operating at 141.7% capacity (85 queued vs 60 target)',
          penalty: 42.5,
        },
        {
          factor: 'Citizen wait delta elevated by 45.0% beyond statutory expectation',
          penalty: 9.0,
        },
      ],
      recommended_action: 'Self-Healing: Auto-reallocate to alternate officer desk node',
      action_type: 'EXECUTE_REROUTE',
    },
    {
      dossier_id: 'SG-2025-1995',
      risk_score: 75,
      severity: 'AT_RISK',
      overdue_margin: 'APPROACHING DEADLINE',
      service_name: 'Issuance of Income Certificate',
      factors: [
        {
          factor: 'Stage dwell time on track (5.7h of 24.0h cap)',
          penalty: 11.8,
        },
        {
          factor: 'Assigned desk load operating at 141.7% capacity (85 queued vs 60 target)',
          penalty: 42.5,
        },
        {
          factor: 'Citizen wait delta elevated by 45.0% beyond statutory expectation',
          penalty: 9.0,
        },
      ],
      recommended_action: 'Expedite Priority: Bump dossier to head of validation queue',
      action_type: 'EXPEDITE_PRIORITY',
    },
  ],
};

const mockOverviewStatsData = {
  total_applications: 3143,
  applications_at_risk: 339,
  applications_breached: 1889,
  sla_adherence_rate: 39.9,
  target_adherence_rate: 98.5,
};

const mockApplicationsData = {
  total_records: 2,
  page: 1,
  limit: 8,
  total_pages: 1,
  items: [
    {
      id: 'app-uuid-1',
      reference_id: 'SG-2025-2899',
      service_type: 'Senior Citizen Pension Disbursement',
      department_id: 'SWD',
      department_name: 'Social Welfare Department',
      submission_time: '2026-10-15T10:00:00Z',
      current_stage: '04. APPROVAL',
      status: 'BREACHED',
      sla_risk_score: 100,
      time_remaining: 'T+12h 30m overdue',
      sha256_hash: '1234567890abcdef',
    },
    {
      id: 'app-uuid-2',
      reference_id: 'SG-2025-1995',
      service_type: 'Issuance of Income Certificate',
      department_id: 'REV',
      department_name: 'Revenue Department',
      submission_time: '2026-10-16T11:00:00Z',
      current_stage: '03. REVENUE_VERIFICATION',
      status: 'AT_RISK',
      sla_risk_score: 75,
      time_remaining: 'T-2h 15m left',
      sha256_hash: 'abcdef1234567890',
    },
  ],
};

const mockDossierDetailData = {
  id: 'app-uuid-1',
  reference_id: 'SG-2025-2899',
  service_type: 'Senior Citizen Pension Disbursement',
  department_id: 'SWD',
  department_name: 'Social Welfare Department',
  applicant_alias: 'Elder Citizen (Fictional Demo Name)',
  current_stage: '04. APPROVAL',
  status: 'BREACHED',
  sla_risk_score: 100,
  time_remaining: 'T+12h 30m overdue',
  sha256_hash: '1234567890abcdef',
  stage_history: [
    {
      id: 1,
      stage_name: '01. SUBMITTED',
      status: 'COMPLETED',
      entered_at: '2026-10-15T10:00:00Z',
      exited_at: '2026-10-15T12:00:00Z',
      dwell_time_seconds: 7200,
      assigned_officer_alias: 'Desk-Node-01',
      validation_notes: 'Initial intake complete',
    },
  ],
  audit_trail: [],
};

describe('SlaIntelligencePage Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.getSlaIntelligence.mockResolvedValue(mockSlaIntelligenceData);
    api.getOverviewStats.mockResolvedValue(mockOverviewStatsData);
    api.getApplications.mockResolvedValue(mockApplicationsData);
    api.getApplicationDossier.mockResolvedValue(mockDossierDetailData);
  });

  test('renders page title, synthetic environment banner, and KPI summary', async () => {
    render(<SlaIntelligencePage />);

    // Header & Disclaimer
    expect(screen.getByRole('heading', { name: /SLA Risk Intelligence & Bottleneck Analytics/i })).toBeInTheDocument();
    expect(screen.getByText(/Synthetic Demo Environment/i)).toBeInTheDocument();

    // KPIs
    await waitFor(() => {
      expect(screen.getByText('1,889')).toBeInTheDocument(); // Breached
      expect(screen.getByText('339')).toBeInTheDocument(); // At risk
      expect(screen.getByText('39.9%')).toBeInTheDocument(); // Adherence
    });
  });

  test('renders statutory pipeline dwell latencies with actual vs cap hours and status badges', async () => {
    render(<SlaIntelligencePage />);

    await waitFor(() => {
      expect(screen.getByText('01. INGESTION')).toBeInTheDocument();
      expect(screen.getByText('02. DOC_VALID')).toBeInTheDocument();
      expect(screen.getByText('05. CERT_GEN')).toBeInTheDocument();
    });

    // Verify progressbar accessibility
    const progressBar = screen.getByRole('progressbar', { name: /01\. INGESTION latency ratio/i });
    expect(progressBar).toBeInTheDocument();
    expect(progressBar).toHaveAttribute('aria-valuenow', '3.1');
  });

  test('renders explainable top at-risk dossiers and shows detailed factor attribution on selection', async () => {
    render(<SlaIntelligencePage />);

    await waitFor(() => {
      expect(screen.getAllByText('SG-2025-2899').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Senior Citizen Pension Disbursement').length).toBeGreaterThan(0);
    });

    // Top dossier factor explanation (selected by default)
    expect(screen.getByText(/Stage dwell time exceeded statutory cap/i)).toBeInTheDocument();
    expect(screen.getByText(/\+57\.3 pts/i)).toBeInTheDocument();
    expect(screen.getByText(/Self-Healing: Auto-reallocate to alternate officer desk node/i)).toBeInTheDocument();
    expect(screen.getAllByText('EXECUTE_REROUTE').length).toBeGreaterThan(0);

    // Click second dossier card to switch explanation
    const secondCard = screen.getByRole('button', { name: /Select dossier SG-2025-1995/i });
    fireEvent.click(secondCard);

    await waitFor(() => {
      expect(screen.getByText(/Stage dwell time on track \(5\.7h of 24\.0h cap\)/i)).toBeInTheDocument();
      expect(screen.getByText(/\+11\.8 pts/i)).toBeInTheDocument();
      expect(screen.getAllByText('EXPEDITE_PRIORITY').length).toBeGreaterThan(0);
    });
  });

  test('displays formula transparency card and non-ML disclosure', async () => {
    render(<SlaIntelligencePage />);

    await waitFor(() => {
      expect(screen.getByText(/RiskScore = clamp\(0, 100/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/1\. Stage Dwell Latency/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. Desk Queue Pressure/i)).toBeInTheDocument();
    expect(screen.getByText(/3\. Citizen Wait Delta/i)).toBeInTheDocument();

    // Expand details
    const expandBtn = screen.getByRole('button', { name: /Expand formula details/i });
    fireEvent.click(expandBtn);

    await waitFor(() => {
      expect(screen.getByText(/Strict Rule-Based Explainability \(Non-ML Disclosure\)/i)).toBeInTheDocument();
      expect(screen.getByText(/deterministic heuristic estimate/i)).toBeInTheDocument();
    });
  });

  test('filters at-risk table by status and triggers search', async () => {
    render(<SlaIntelligencePage />);

    await waitFor(() => {
      expect(screen.getByText('At-Risk & Breached Applications Register')).toBeInTheDocument();
    });

    // Click Breached filter
    const breachedBtn = screen.getByRole('button', { name: /^Breached$/i });
    fireEvent.click(breachedBtn);

    await waitFor(() => {
      expect(api.getApplications).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'BREACHED',
        })
      );
    });

    // Type in search box
    const searchInput = screen.getByPlaceholderText(/Filter by Reference ID/i);
    fireEvent.change(searchInput, { target: { value: 'Pension' } });

    await waitFor(() => {
      expect(api.getApplications).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'Pension',
        })
      );
    });
  });

  test('opens application dossier modal from table eye button', async () => {
    render(<SlaIntelligencePage />);

    // Wait for table to load and find the view button
    const viewBtn = await screen.findByRole('button', { name: /View dossier modal for SG-2025-2899/i });
    fireEvent.click(viewBtn);

    await waitFor(() => {
      expect(api.getApplicationDossier).toHaveBeenCalledWith('app-uuid-1');
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  test('handles API errors gracefully with error banner and retry action', async () => {
    api.getSlaIntelligence.mockRejectedValueOnce(new Error('SLA Engine Service Unavailable (503)'));

    render(<SlaIntelligencePage />);

    await waitFor(() => {
      expect(screen.getByText(/SLA Engine Service Unavailable \(503\)/i)).toBeInTheDocument();
    });

    // Click retry
    api.getSlaIntelligence.mockResolvedValueOnce(mockSlaIntelligenceData);
    const retryBtn = screen.getByRole('button', { name: /Retry/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getAllByText('SG-2025-2899').length).toBeGreaterThan(0);
    });
  });

  test('handles missing or partial data without crash', async () => {
    api.getSlaIntelligence.mockResolvedValueOnce({
      model_info: {},
      pipeline_dwell_latency: [],
      explainable_dossiers: [],
    });
    api.getOverviewStats.mockResolvedValueOnce({});
    api.getApplications.mockResolvedValueOnce({ total_records: 0, items: [] });

    render(<SlaIntelligencePage />);

    await waitFor(() => {
      expect(screen.getByText('0 / 0')).toBeInTheDocument();
    });
  });
});
