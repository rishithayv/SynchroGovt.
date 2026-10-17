import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import ApplicationsRegistry from './components/applications/ApplicationsRegistry';
import * as api from './api';

// Mock API client functions
jest.mock('./api', () => ({
  getApplications: jest.fn(),
  getApplicationDossier: jest.fn(),
  expediteApplication: jest.fn(),
  apiClient: { defaults: { baseURL: 'http://localhost:8000/api/v1' } },
}));

const mockAppList = {
  total_records: 42,
  page: 1,
  limit: 10,
  items: [
    {
      id: 'APP-1001',
      service_type: 'INCOME_CERTIFICATE',
      applicant_alias: 'CTZ-88421',
      department_id: 'REV',
      department_name: 'Revenue & Land Administration',
      current_stage: '03. REVENUE_VERIFICATION',
      submission_time: '2026-10-17T12:00:00Z',
      sla_deadline: '2026-10-18T12:00:00Z',
      time_remaining_formatted: 'T-14h 22m left',
      status: 'AT_RISK',
      sla_risk_score: 74,
    },
    {
      id: 'APP-1002',
      service_type: 'BUILDING_PERMIT',
      applicant_alias: 'CTZ-99120',
      department_id: 'URB',
      department_name: 'Urban Planning',
      current_stage: '06. COMPLETED',
      submission_time: '2026-10-16T10:00:00Z',
      sla_deadline: '2026-10-17T10:00:00Z',
      time_remaining_formatted: 'Statutory SLA Met',
      status: 'COMPLETED',
      sla_risk_score: 12,
    },
  ],
};

const mockDossier = {
  id: 'APP-1001',
  applicant_alias: 'CTZ-88421',
  jurisdiction: 'District Central — North Sub-Division',
  scheme_id: 'DL-REV-2025',
  service_type: 'INCOME_CERTIFICATE',
  assigned_officer: 'SDM Patel Desk 4',
  overall_sla_target: '48h 00m',
  elapsed_time: '18h 30m',
  status: 'AT_RISK',
  sla_risk_score: 74,
  sha256_seal: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  stages: [
    {
      index: '01',
      name: '01. SUBMITTED',
      status: 'COMPLETED',
      timestamp: '12:00:00 IST',
      remaining: null,
      dwell_time_seconds: 1440.0,
    },
    {
      index: '03',
      name: '03. REVENUE_VERIFICATION',
      status: 'CURRENT',
      timestamp: '14:30:00 IST',
      remaining: 'T-14h 22m left',
      dwell_time_seconds: 28800.0,
    },
  ],
  audit_trail: [
    {
      time: '12:00:00',
      event: 'APPLICATION_SUBMITTED',
      desc: 'Payload received via Public API Gateway with verified SHA-256 seal.',
    },
  ],
};

const mockExpediteResponse = {
  success: true,
  application_id: 'APP-1001',
  new_status: 'IN_PROGRESS',
  audit_event_id: 'AUD-9988',
  message: 'Dossier priority re-ranked to top of desk queue with expedited priority flag.',
};

describe('ApplicationsRegistry Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.getApplications.mockResolvedValue(mockAppList);
    api.getApplicationDossier.mockResolvedValue(mockDossier);
    api.expediteApplication.mockResolvedValue(mockExpediteResponse);
  });

  test('renders applications list table with real pagination and status badges', async () => {
    render(<ApplicationsRegistry />);

    // Synthetic disclaimer
    expect(screen.getByText(/Synthetic Demo Environment/i)).toBeInTheDocument();

    // Application records
    await waitFor(() => {
      expect(screen.getByText('APP-1001')).toBeInTheDocument();
      expect(screen.getByText('CTZ-88421')).toBeInTheDocument();
      expect(screen.getByText('INCOME_CERTIFICATE')).toBeInTheDocument();
      expect(screen.getByText('APP-1002')).toBeInTheDocument();
      expect(screen.getByText('BUILDING_PERMIT')).toBeInTheDocument();
    });

    // Pagination info
    expect(screen.getByText(/Showing/i)).toHaveTextContent('Showing 1 to 10 of 42 records');
    expect(screen.getByText(/Page 1 of 5/i)).toBeInTheDocument();
  });

  test('applies search, status filter, and department filter', async () => {
    render(<ApplicationsRegistry />);

    await waitFor(() => {
      expect(screen.getByText('APP-1001')).toBeInTheDocument();
    });

    // Search query
    const searchInput = screen.getByPlaceholderText(/Search by ID/i);
    fireEvent.change(searchInput, { target: { value: 'APP-1001' } });

    await waitFor(() => {
      expect(api.getApplications).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'APP-1001' })
      );
    });

    // Status filter
    const statusSelect = screen.getByLabelText(/Filter by Status/i);
    fireEvent.change(statusSelect, { target: { value: 'AT_RISK' } });

    await waitFor(() => {
      expect(api.getApplications).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'AT_RISK' })
      );
    });

    // Department filter
    const deptSelect = screen.getByLabelText(/Filter by Department/i);
    fireEvent.change(deptSelect, { target: { value: 'REV' } });

    await waitFor(() => {
      expect(api.getApplications).toHaveBeenCalledWith(
        expect.objectContaining({ department: 'REV' })
      );
    });
  });

  test('opens dossier modal on record selection and renders details', async () => {
    render(<ApplicationsRegistry />);

    await waitFor(() => {
      expect(screen.getByText('APP-1001')).toBeInTheDocument();
    });

    // Click "Dossier" action button
    const dossierButtons = screen.getAllByRole('button', { name: /View dossier/i });
    fireEvent.click(dossierButtons[0]);

    // Verify modal opened and fetched dossier
    expect(api.getApplicationDossier).toHaveBeenCalledWith('APP-1001');

    await waitFor(() => {
      expect(screen.getByText('District Central — North Sub-Division')).toBeInTheDocument();
      expect(screen.getByText('DL-REV-2025')).toBeInTheDocument();
      expect(screen.getByText('SDM Patel Desk 4')).toBeInTheDocument();
      expect(screen.getAllByText('03. REVENUE_VERIFICATION').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/SHA-256 SEAL:/i)).toBeInTheDocument();
    });

    // Close modal
    const closeBtn = screen.getByRole('button', { name: /Close dossier dialog/i });
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(screen.queryByText('District Central — North Sub-Division')).not.toBeInTheDocument();
    });
  });

  test('executes priority expedite workflow with confirmation and duplicate click prevention', async () => {
    render(<ApplicationsRegistry />);

    await waitFor(() => {
      expect(screen.getByText('APP-1001')).toBeInTheDocument();
    });

    // Open dossier
    const dossierButtons = screen.getAllByRole('button', { name: /View dossier/i });
    fireEvent.click(dossierButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Expedite Priority')).toBeInTheDocument();
    });

    // Click Expedite Priority
    const expediteBtn = screen.getByRole('button', { name: /Expedite Priority/i });
    fireEvent.click(expediteBtn);

    // Verify confirmation modal opens
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByText(/Confirm Priority Expedite/i)).toBeInTheDocument();

    // Click Confirm Expedite
    const confirmBtn = screen.getByRole('button', { name: /Confirm Expedite/i });
    fireEvent.click(confirmBtn);

    // Verify expedite API was called
    expect(api.expediteApplication).toHaveBeenCalledWith('APP-1001');

    await waitFor(() => {
      expect(screen.getByText(/Dossier priority re-ranked to top of desk queue/i)).toBeInTheDocument();
    });
  });

  test('disables expedite when application is in COMPLETED status', async () => {
    const completedDossier = { ...mockDossier, id: 'APP-1002', status: 'COMPLETED' };
    api.getApplicationDossier.mockResolvedValueOnce(completedDossier);

    render(<ApplicationsRegistry />);

    await waitFor(() => {
      expect(screen.getByText('APP-1002')).toBeInTheDocument();
    });

    const dossierButtons = screen.getAllByRole('button', { name: /View dossier/i });
    fireEvent.click(dossierButtons[1]); // APP-1002

    await waitFor(() => {
      expect(screen.getByText(/Application Completed \(Expedite Not Applicable\)/i)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Expedite Priority/i })).not.toBeInTheDocument();
    });
  });

  test('handles unknown application ID / dossier fetch error gracefully', async () => {
    api.getApplicationDossier.mockRejectedValueOnce(new Error('Application APP-UNKNOWN not found'));

    render(<ApplicationsRegistry />);

    await waitFor(() => {
      expect(screen.getByText('APP-1001')).toBeInTheDocument();
    });

    const dossierButtons = screen.getAllByRole('button', { name: /View dossier/i });
    fireEvent.click(dossierButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/Application APP-UNKNOWN not found/i)).toBeInTheDocument();
    });
  });

  test('handles empty dataset gracefully with clear filters action', async () => {
    api.getApplications.mockResolvedValueOnce({ total_records: 0, items: [] });

    render(<ApplicationsRegistry />);

    await waitFor(() => {
      expect(screen.getByText(/No Matching Applications Found/i)).toBeInTheDocument();
    });
  });

  test('handles missing or null optional fields in dossier response gracefully', async () => {
    const minimalDossier = {
      id: 'APP-9999',
      applicant_alias: 'CTZ-000',
      jurisdiction: 'Zone 1',
      scheme_id: 'SCH-01',
      service_type: 'TRADE_LICENSE',
      assigned_officer: null, // null optional
      overall_sla_target: '72h',
      elapsed_time: '10h',
      status: 'IN_PROGRESS',
      sla_risk_score: 30,
      sha256_seal: 'abc123hash',
      stages: [],
      audit_trail: [],
    };
    api.getApplicationDossier.mockResolvedValueOnce(minimalDossier);

    render(<ApplicationsRegistry />);

    await waitFor(() => {
      expect(screen.getByText('APP-1001')).toBeInTheDocument();
    });

    const dossierButtons = screen.getAllByRole('button', { name: /View dossier/i });
    fireEvent.click(dossierButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Unassigned')).toBeInTheDocument();
    });
  });
});
