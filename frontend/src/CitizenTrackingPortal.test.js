import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import CitizenTrackingPortal from './components/citizen/CitizenTrackingPortal';
import * as api from './api';

// Mock API client functions
jest.mock('./api', () => ({
  trackCitizenApplication: jest.fn(),
  simulateCitizenSubmission: jest.fn(),
  apiClient: { defaults: { baseURL: 'http://localhost:8000/api/v1' } },
}));

const mockTrackingResponse = {
  reference_id: 'SG-2025-1001',
  service_title: 'Income Certificate Issuance',
  applicant_alias: 'Aarav Sharma (Fictional Demo Name)',
  submission_date: '17 Oct 2026, 02:40 PM',
  statutory_sla: 'Standard (48h Statutory SLA)',
  current_stage: '03. REVENUE_VERIFICATION',
  estimated_disposition: '24h 12m remaining',
  progress_percentage: 55,
  self_healing_status: 'Nominal: Automated intake cleared without officer intervention.',
  verification_seal: {
    token_id: 'QX-9982-SYNCHRO-NODE-DEL#0x012b37c5e4bf4',
    hash_status: 'SHA256:VALID',
    issued_by: 'DEL-NODE-SIG',
  },
};

const mockSubmissionResponse = {
  success: true,
  generated_reference_id: 'SG-2025-5002',
  assigned_stage: '01. APPLICATION_SUBMITTED',
  intake_hash: '9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b',
  disclaimer: 'Fictional demonstration record. Zero PII stored.',
};

describe('CitizenTrackingPortal Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.trackCitizenApplication.mockResolvedValue(mockTrackingResponse);
    api.simulateCitizenSubmission.mockResolvedValue(mockSubmissionResponse);
  });

  test('renders initial portal view and accessibility labels', async () => {
    render(<CitizenTrackingPortal />);

    // Header and synthetic disclaimer
    expect(screen.getByText(/Public Citizen Service Delivery Portal/i)).toBeInTheDocument();
    expect(screen.getByText(/Synthetic Demo Environment/i)).toBeInTheDocument();

    // Key controls
    expect(screen.getByRole('button', { name: /Submit demo application/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Enter reference ID/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('SG-2025-1001')).toBeInTheDocument();
    });
  });

  test('validates empty and invalid reference ID before sending request', async () => {
    render(<CitizenTrackingPortal />);

    await waitFor(() => {
      expect(screen.getByText('SG-2025-1001')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/Enter reference ID/i);
    fireEvent.change(searchInput, { target: { value: '   ' } });

    const trackBtn = screen.getByRole('button', { name: /Track Application/i });
    fireEvent.click(trackBtn);

    await waitFor(() => {
      expect(screen.getByText(/Please enter a valid application reference ID/i)).toBeInTheDocument();
    });
  });

  test('renders tracked application record with progress bar and plain language explanation', async () => {
    render(<CitizenTrackingPortal />);

    await waitFor(() => {
      expect(screen.getByText('SG-2025-1001')).toBeInTheDocument();
      expect(screen.getByText('Income Certificate Issuance')).toBeInTheDocument();
      expect(screen.getByText('Aarav Sharma (Fictional Demo Name)')).toBeInTheDocument();
      expect(screen.getByText('55% Complete')).toBeInTheDocument();
      expect(screen.getByText(/What This Stage Means/i)).toBeInTheDocument();
      expect(screen.getByText(/Department case officers are cross-referencing land/i)).toBeInTheDocument();
    });

    // Verification seal
    expect(screen.getByText(/SHA256:VALID/i)).toBeInTheDocument();
    expect(screen.getByText(/DEL-NODE-SIG/i)).toBeInTheDocument();

    // Progress bar accessibility
    const progressBar = screen.getByRole('progressbar', { name: /Application lifecycle progress/i });
    expect(progressBar).toHaveAttribute('aria-valuenow', '55');
  });

  test('handles unknown reference ID with citizen-friendly not-found state', async () => {
    render(<CitizenTrackingPortal />);
    await waitFor(() => {
      expect(screen.getByText('SG-2025-1001')).toBeInTheDocument();
    });

    api.trackCitizenApplication.mockRejectedValueOnce({
      status: 404,
      message: 'Application reference SG-2099-UNKNOWN not found in public registry',
    });

    const searchInput = screen.getByPlaceholderText(/Enter reference ID/i);
    fireEvent.change(searchInput, { target: { value: 'SG-2099-UNKNOWN' } });

    const trackBtn = screen.getByRole('button', { name: /Track Application/i });
    fireEvent.click(trackBtn);

    await waitFor(() => {
      expect(screen.getByText('Reference ID Not Found')).toBeInTheDocument();
      expect(screen.getByText(/No application matching reference "SG-2099-UNKNOWN"/i)).toBeInTheDocument();
    });
  });

  test('handles gateway server errors with ErrorBanner and retry action', async () => {
    render(<CitizenTrackingPortal />);
    await waitFor(() => {
      expect(screen.getByText('SG-2025-1001')).toBeInTheDocument();
    });

    api.trackCitizenApplication.mockRejectedValueOnce(new Error('Gateway timeout (504)'));

    const searchInput = screen.getByPlaceholderText(/Enter reference ID/i);
    fireEvent.change(searchInput, { target: { value: 'SG-2025-5001' } });

    const trackBtn = screen.getByRole('button', { name: /Track Application/i });
    fireEvent.click(trackBtn);

    await waitFor(() => {
      expect(screen.getByText(/Gateway timeout \(504\)/i)).toBeInTheDocument();
    });
  });

  test('opens demo submission modal, executes intake simulation, and tracks new record', async () => {
    render(<CitizenTrackingPortal />);
    await waitFor(() => {
      expect(screen.getByText('SG-2025-1001')).toBeInTheDocument();
    });

    const submitModalBtn = screen.getByRole('button', { name: /Submit demo application/i });
    fireEvent.click(submitModalBtn);

    // Verify modal opened
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Submit Demo Application/i })).toBeInTheDocument();

    // Fill in demo citizen name
    const aliasInput = screen.getByPlaceholderText(/e.g. Aarav Sharma/i);
    fireEvent.change(aliasInput, { target: { value: 'Kavita Bhatt (Synthetic Non-PII)' } });

    // Submit form
    const dispatchBtn = screen.getByRole('button', { name: /Dispatch Demo Submission/i });
    fireEvent.click(dispatchBtn);

    await waitFor(() => {
      expect(api.simulateCitizenSubmission).toHaveBeenCalledWith(
        expect.objectContaining({
          applicant_alias: 'Kavita Bhatt (Synthetic Non-PII)',
          is_synthetic_acknowledged: true,
        })
      );
    });

    // Verify generated reference ID is displayed
    await waitFor(() => {
      expect(screen.getByText('SG-2025-5002')).toBeInTheDocument();
    });

    // Click "Track This Application"
    const trackNewBtn = screen.getByRole('button', { name: /Track This Application/i });
    fireEvent.click(trackNewBtn);

    // Verify modal closed and tracked new ID
    await waitFor(() => {
      expect(api.trackCitizenApplication).toHaveBeenCalledWith('SG-2025-5002');
    });
  });

  test('submission form enforces validation rules', async () => {
    render(<CitizenTrackingPortal />);
    await waitFor(() => {
      expect(screen.getByText('SG-2025-1001')).toBeInTheDocument();
    });

    const submitModalBtn = screen.getByRole('button', { name: /Submit demo application/i });
    fireEvent.click(submitModalBtn);

    // Provide empty/short alias
    const aliasInput = screen.getByPlaceholderText(/e.g. Aarav Sharma/i);
    fireEvent.change(aliasInput, { target: { value: 'AB' } }); // < 3 characters

    const dispatchBtn = screen.getByRole('button', { name: /Dispatch Demo Submission/i });
    fireEvent.click(dispatchBtn);

    await waitFor(() => {
      expect(screen.getByText(/Applicant alias must be at least 3 characters/i)).toBeInTheDocument();
    });
    expect(api.simulateCitizenSubmission).not.toHaveBeenCalled();
  });

  test('privacy safeguard: internal-only fields are never rendered in public tracking', async () => {
    render(<CitizenTrackingPortal />);

    await waitFor(() => {
      expect(screen.getByText('SG-2025-1001')).toBeInTheDocument();
    });

    // Confirm internal database keys, officer internal notes, private credentials are not exposed
    expect(screen.queryByText(/internal_db_id/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/officer_private_notes/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/raw_audit_payload/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/password_hash/i)).not.toBeInTheDocument();
  });
});
