import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

import GovernanceAuditPage from './components/audit/GovernanceAuditPage';
import * as api from './api';

// Mock the API client module
jest.mock('./api', () => ({
  getAuditLogs: jest.fn(),
  verifyAuditChain: jest.fn(),
}));

const mockAuditLogsResponse = {
  total_records: 1420,
  ledger_chain_root: '0000000000000000000000000000000000000000000000000000000000000000',
  consensus_engine: 'M4_LOCAL_DETERMINISTIC',
  is_chain_valid: true,
  page: 1,
  limit: 10,
  summary: {
    total_events: 1420,
    category_counts: { SERVICE: 700, OFFICER: 450, CITIZEN: 270 },
    status_counts: { SUCCESS: 1200, TRIGGERED: 200, WARNING: 20 },
    unique_actors: 6,
  },
  items: [
    {
      id: 'EVT-10001',
      timestamp: '2026-10-17T14:00:00Z',
      actor_entity: 'Watchdog Orchestrator',
      actor_category: 'SERVICE',
      event_type: 'AUTO_RECOVERY_TRIGGERED',
      target_node: 'DEL-PROD-01',
      status: 'SUCCESS',
      sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      execution_node: 'DEL-PROD-01',
      duration_ms: 124.5,
      payload: { action: 'AUTO_RECOVERY_TRIGGERED', node: 'DEL-PROD-01', duration_ms: 124.5 },
    },
    {
      id: 'EVT-10002',
      timestamp: '2026-10-17T14:05:00Z',
      actor_entity: 'Sub-Divisional Magistrate',
      actor_category: 'OFFICER',
      event_type: 'EXPEDITE_PRIORITY_APPLIED',
      target_node: 'SG-2025-1042',
      status: 'SUCCESS',
      sha256: 'a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0',
      execution_node: 'DEL-PROD-01',
      duration_ms: 45.2,
      payload: { action: 'EXPEDITE_PRIORITY_APPLIED', target_ref: 'SG-2025-1042' },
    },
  ],
};

describe('GovernanceAuditPage Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders loading spinner initially while fetching audit logs', () => {
    api.getAuditLogs.mockReturnValue(new Promise(() => {})); // Never resolves
    render(<GovernanceAuditPage />);

    expect(
      screen.getByText(/Reading sequential cryptographic ledger from SQLite WAL/i)
    ).toBeInTheDocument();
  });

  test('renders audit ledger records, summary cards, and chain status upon successful load', async () => {
    api.getAuditLogs.mockResolvedValueOnce(mockAuditLogsResponse);
    render(<GovernanceAuditPage />);

    await waitFor(() => {
      expect(screen.getByText('EVT-10001')).toBeInTheDocument();
      expect(screen.getByText('EVT-10002')).toBeInTheDocument();
    });

    // Check Summary Cards
    expect(screen.getAllByText('1,420').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('INTACT & SEALED')).toBeInTheDocument();
    expect(screen.getByText('6 Distinct Actor Entities')).toBeInTheDocument();


    // Check Table Headers & Entries
    expect(screen.getByText('Watchdog Orchestrator')).toBeInTheDocument();
    expect(screen.getByText('Sub-Divisional Magistrate')).toBeInTheDocument();
    expect(screen.getByText('SG-2025-1042')).toBeInTheDocument();
  });

  test('renders empty state when no audit records are found', async () => {
    api.getAuditLogs.mockResolvedValueOnce({
      total_records: 0,
      ledger_chain_root: '0000000000000000000000000000000000000000000000000000000000000000',
      consensus_engine: 'M4_LOCAL_DETERMINISTIC',
      is_chain_valid: true,
      page: 1,
      limit: 10,
      items: [],
    });
    render(<GovernanceAuditPage />);

    await waitFor(() => {
      expect(screen.getByText('No Audit Records Found')).toBeInTheDocument();
    });
  });

  test('renders error banner when API fails and handles retry', async () => {
    api.getAuditLogs.mockRejectedValueOnce(new Error('Connection refused to SQLite WAL cluster.'));
    render(<GovernanceAuditPage />);

    await waitFor(() => {
      expect(
        screen.getByText(/Connection refused to SQLite WAL cluster/i)
      ).toBeInTheDocument();
    });

    // Mock success for retry
    api.getAuditLogs.mockResolvedValueOnce(mockAuditLogsResponse);
    const retryBtn = screen.getByRole('button', { name: /retry/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByText('EVT-10001')).toBeInTheDocument();
    });
  });

  test('handles search, category filtering, and reset', async () => {
    api.getAuditLogs.mockResolvedValue(mockAuditLogsResponse);
    render(<GovernanceAuditPage />);

    await waitFor(() => {
      expect(screen.getByText('EVT-10001')).toBeInTheDocument();
    });

    // Search
    const searchInput = screen.getByLabelText(/Search audit events/i);
    fireEvent.change(searchInput, { target: { value: 'Watchdog' } });

    await waitFor(() => {
      expect(api.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'Watchdog', page: 1 })
      );
    });

    // Category Filter
    const categorySelect = screen.getByLabelText(/Filter by Actor Category/i);
    fireEvent.change(categorySelect, { target: { value: 'SERVICE' } });

    await waitFor(() => {
      expect(api.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({ actor_category: 'SERVICE', page: 1 })
      );
    });

    // Reset button should appear
    const resetBtn = screen.getByRole('button', { name: /Reset all filters/i });
    fireEvent.click(resetBtn);

    await waitFor(() => {
      expect(searchInput.value).toBe('');
      expect(categorySelect.value).toBe('ALL');
    });
  });

  test('handles pagination navigation', async () => {
    api.getAuditLogs.mockResolvedValue({
      ...mockAuditLogsResponse,
      total_records: 30,
      page: 1,
      limit: 10,
    });
    render(<GovernanceAuditPage />);

    await waitFor(() => {
      expect(
        screen.getByText(
          (content, element) =>
            element?.tagName?.toLowerCase() === 'span' && /Page\s+1\s+of\s+3/.test(element.textContent)
        )
      ).toBeInTheDocument();
    });


    const nextBtn = screen.getByRole('button', { name: /Next page/i });
    fireEvent.click(nextBtn);

    await waitFor(() => {
      expect(api.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2 })
      );
    });
  });

  test('opens event detail modal and displays full stored fields', async () => {
    api.getAuditLogs.mockResolvedValueOnce(mockAuditLogsResponse);
    render(<GovernanceAuditPage />);

    await waitFor(() => {
      expect(screen.getByText('EVT-10001')).toBeInTheDocument();
    });

    const inspectBtn = screen.getByRole('button', { name: /Inspect event EVT-10001/i });
    fireEvent.click(inspectBtn);

    // Modal should be open
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('STORED PAYLOAD JSON CONTEXT')).toBeInTheDocument();
    expect(
      screen.getByText('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
    ).toBeInTheDocument();

    // Close via close button
    const closeBtn = screen.getByRole('button', { name: /Close modal/i });
    fireEvent.click(closeBtn);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('closes detail modal on Escape key press', async () => {
    api.getAuditLogs.mockResolvedValueOnce(mockAuditLogsResponse);
    render(<GovernanceAuditPage />);

    await waitFor(() => {
      expect(screen.getByText('EVT-10001')).toBeInTheDocument();
    });

    const inspectBtn = screen.getByRole('button', { name: /Inspect event EVT-10001/i });
    fireEvent.click(inspectBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('executes real-time cryptographic verification with success state', async () => {
    api.getAuditLogs.mockResolvedValueOnce(mockAuditLogsResponse);
    api.verifyAuditChain.mockResolvedValueOnce({
      is_intact: true,
      status: 'VERIFIED_INTACT',
      total_records: 1420,
      verified_records: 1420,
      genesis_hash: '0000000000000000000000000000000000000000000000000000000000000000',
      latest_hash: 'a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0',
      reason: 'Continuous SHA-256 hash chaining validated across all sequential audit entries.',
      verified_at: '2026-10-17T14:30:00Z',
    });

    render(<GovernanceAuditPage />);

    await waitFor(() => {
      expect(screen.getByText('EVT-10001')).toBeInTheDocument();
    });

    const verifyBtn = screen.getByRole('button', { name: /Verify SHA-256 chain integrity/i });
    fireEvent.click(verifyBtn);

    await waitFor(() => {
      expect(api.verifyAuditChain).toHaveBeenCalledTimes(1);
      expect(
        screen.getByText(/UNBROKEN HASH CHAIN: 100% VERIFIED & INTACT/i)
      ).toBeInTheDocument();
    });
  });

  test('executes real-time cryptographic verification with tamper detected state', async () => {
    api.getAuditLogs.mockResolvedValue(mockAuditLogsResponse);
    api.verifyAuditChain.mockResolvedValueOnce({

      is_intact: false,
      status: 'TAMPER_DETECTED',
      total_records: 1420,
      verified_records: 9,
      genesis_hash: '0000000000000000000000000000000000000000000000000000000000000000',
      compromised_record_id: 'EVT-10010',
      compromised_index: 9,
      reason: 'Tamper detected at record index 9 (ID: EVT-10010). Stored seal does not match calculated hash.',
      verified_at: '2026-10-17T14:32:00Z',
    });

    render(<GovernanceAuditPage />);

    await waitFor(() => {
      expect(screen.getByText('EVT-10001')).toBeInTheDocument();
    });

    const verifyBtn = screen.getByRole('button', { name: /Verify SHA-256 chain integrity/i });
    fireEvent.click(verifyBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/TAMPER DETECTED IN AUDIT LEDGER/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Compromised Record ID: EVT-10010/i)
      ).toBeInTheDocument();
    });
  });

  test('renders truthful RBAC governance panel with simulated demo mode disclosure', async () => {
    api.getAuditLogs.mockResolvedValueOnce(mockAuditLogsResponse);
    render(<GovernanceAuditPage />);

    await waitFor(() => {
      expect(
        screen.getByText(/Governance & Role-Based Access Control Architecture/i)
      ).toBeInTheDocument();
    });

    // Check honest disclosure text
    expect(
      screen.getByText(/Security Architecture Disclosure \(Local Hackathon Demo Mode\):/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/operate without mandatory bearer token headers/i)
    ).toBeInTheDocument();

    // Check Read-Only vs State-Mutating badges
    expect(screen.getAllByText('READ-ONLY').length).toBeGreaterThan(0);
    expect(screen.getAllByText('STATE-MUTATING').length).toBeGreaterThan(0);

    // Filter by CITIZEN persona
    const citizenTab = screen.getByRole('tab', { name: 'CITIZEN' });
    fireEvent.click(citizenTab);

    expect(screen.getByText('Citizen Applicant')).toBeInTheDocument();
    expect(screen.getByText('Submit Application')).toBeInTheDocument();
  });
});
