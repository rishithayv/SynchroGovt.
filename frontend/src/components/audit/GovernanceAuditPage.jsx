import React, { useState, useEffect, useCallback } from 'react';
import { Shield, Database, RefreshCw, AlertTriangle, FileText } from 'lucide-react';
import { getAuditLogs } from '../../api';
import AuditSummaryCards from './AuditSummaryCards';
import ChainIntegrityVerifier from './ChainIntegrityVerifier';
import RbacGovernancePanel from './RbacGovernancePanel';
import AuditFilterBar from './AuditFilterBar';
import AuditLedgerTable from './AuditLedgerTable';
import AuditEventDetailModal from './AuditEventDetailModal';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorBanner from '../common/ErrorBanner';
import EmptyState from '../common/EmptyState';
import Button from '../common/Button';

/**
 * GovernanceAuditPage: Master page for Increment 9.
 * Provides immutable audit logs inspection, real-time SHA-256 chain-integrity
 * verification, and truthful RBAC governance mapping.
 */
export default function GovernanceAuditPage() {
  const [logsData, setLogsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & Pagination State
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [eventType, setEventType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const limit = 10;

  // Selected event for detail modal
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Dynamic chain validity (updated by Verifier)
  const [dynamicChainValid, setDynamicChainValid] = useState(null);

  // Fetch audit logs from backend API
  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit,
      };
      if (search.trim()) params.search = search.trim();
      if (category && category !== 'ALL') params.actor_category = category;
      if (eventType) params.event_type = eventType;
      if (status) params.status = status;

      const data = await getAuditLogs(params);
      setLogsData(data);
      setDynamicChainValid((prev) => (prev === null ? data.is_chain_valid : prev));
    } catch (err) {
      setError(err.message || 'Failed to load audit ledger logs.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, category, eventType, status]);


  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Handle filter changes (resets page to 1)
  const handleSearchChange = (newSearch) => {
    setSearch(newSearch);
    setPage(1);
  };

  const handleCategoryChange = (newCategory) => {
    setCategory(newCategory);
    setPage(1);
  };

  const handleEventTypeChange = (newType) => {
    setEventType(newType);
    setPage(1);
  };

  const handleStatusChange = (newStatus) => {
    setStatus(newStatus);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategory('ALL');
    setEventType('');
    setStatus('');
    setPage(1);
  };

  const isFiltered = Boolean(search || (category && category !== 'ALL') || eventType || status);

  const handleVerificationComplete = (verificationResult) => {
    setDynamicChainValid(verificationResult.is_intact);
  };

  const isChainValid = dynamicChainValid !== null ? dynamicChainValid : logsData?.is_chain_valid ?? true;

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <div className="p-5 rounded-lg bg-synchro-container border border-synchro-border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-synchro-cyan" aria-hidden="true" />
            <h1 className="text-lg sm:text-xl font-bold font-sans tracking-tight text-synchro-textMain">
              Governance & Tamper-Evident Audit Ledger
            </h1>
            <span className="px-2 py-0.5 rounded text-[11px] font-mono uppercase bg-synchro-card text-synchro-cyan border border-synchro-border">
              Increment 9
            </span>
          </div>
          <p className="text-xs sm:text-sm text-synchro-textMuted font-mono">
            Sequential SHA-256 cryptographic chain, tamper detection, and truthful role-based access control.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchLogs}
            disabled={loading}
            icon={RefreshCw}
            aria-label="Refresh audit logs"
          >
            Refresh Ledger
          </Button>
        </div>
      </div>

      {/* 2. Real-Time Cryptographic Chain Integrity Verifier */}
      <ChainIntegrityVerifier
        initialValid={isChainValid}
        onVerificationComplete={handleVerificationComplete}
      />

      {/* 3. High-Level Telemetry Cards (Derived Strictly from Backend Data) */}
      <AuditSummaryCards
        summary={logsData?.summary}
        totalRecords={logsData?.total_records ?? 0}
        isChainValid={isChainValid}
        consensusEngine={logsData?.consensus_engine || 'M4_LOCAL_DETERMINISTIC'}
        ledgerChainRoot={logsData?.ledger_chain_root || '0000000000000000000000000000000000000000000000000000000000000000'}
      />

      {/* 4. RBAC & Governance Architecture Panel */}
      <RbacGovernancePanel />

      {/* 5. Filter & Search Controls */}
      <AuditFilterBar
        search={search}
        onSearchChange={handleSearchChange}
        category={category}
        onCategoryChange={handleCategoryChange}
        eventType={eventType}
        onEventTypeChange={handleEventTypeChange}
        status={status}
        onStatusChange={handleStatusChange}
        onResetFilters={handleResetFilters}
        isFiltered={isFiltered}
      />

      {/* 6. Main Audit Ledger Records View */}
      {loading ? (
        <div className="p-12 flex flex-col items-center justify-center bg-synchro-card border border-synchro-border rounded-lg">
          <LoadingSpinner size="lg" label="Reading sequential cryptographic ledger from SQLite WAL..." />
        </div>

      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchLogs} />
      ) : !logsData || logsData.items.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No Audit Records Found"
          description={
            isFiltered
              ? 'No audit entries matched the selected filter criteria. Try resetting filters or adjusting search keywords.'
              : 'The audit ledger is currently empty.'
          }
          actionLabel={isFiltered ? 'Reset Filters' : 'Refresh Ledger'}
          onAction={isFiltered ? handleResetFilters : fetchLogs}
        />
      ) : (
        <AuditLedgerTable
          items={logsData.items}
          page={logsData.page}
          limit={logsData.limit}
          totalRecords={logsData.total_records}
          onPageChange={setPage}
          onSelectEvent={setSelectedEvent}
        />
      )}

      {/* 7. Event Detail Modal */}
      {selectedEvent && (
        <AuditEventDetailModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}

      {/* 8. Synthetic Environment & Budget Disclosure Banner */}
      <div className="p-4 rounded-lg bg-synchro-card border border-synchro-border text-xs font-mono text-synchro-textMuted flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-synchro-emerald" />
          <span>Synthetic Audit Ledger: 100% fictional civic records, zero PII, local SQLite WAL mode.</span>
        </div>
        <div className="flex items-center gap-4 text-synchro-textDim">
          <span>BUDGET: ₹0 Local Stack</span>
          <span>INTEGRITY: SHA-256 Hash Chain</span>
        </div>
      </div>
    </div>
  );
}
