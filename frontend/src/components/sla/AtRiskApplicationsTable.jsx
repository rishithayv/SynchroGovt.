import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Eye,
  AlertTriangle,
  Clock,
  Layers,
} from 'lucide-react';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorBanner from '../common/ErrorBanner';
import EmptyState from '../common/EmptyState';
import { getApplications } from '../../api';

/**
 * AtRiskApplicationsTable: Dedicated registry table targeting breached and at-risk
 * applications with server-side pagination, search, and deep-link inspect triggers.
 */
export default function AtRiskApplicationsTable({
  onSelectDossier,
  onOpenDossierModal,
  selectedDossierId,
  className = '',
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL_RISK'); // 'ALL_RISK' | 'BREACHED' | 'AT_RISK'
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);

  const [appsData, setAppsData] = useState({ total_records: 0, items: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch applications
  const fetchAtRiskApps = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit,
      };

      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }

      if (riskFilter === 'BREACHED') {
        params.status = 'BREACHED';
      } else if (riskFilter === 'AT_RISK') {
        params.status = 'AT_RISK';
      } else {
        // Backend doesn't support comma-separated status in single param,
        // so query AT_RISK or BREACHED. We can fetch BREACHED by default
        // or query without status and client filter if needed, OR backend accepts status.
        // Let's pass status="BREACHED" if BREACHED, status="AT_RISK" if AT_RISK,
        // or if ALL_RISK pass status=None to get risk-first ordered apps or query 'AT_RISK'.
        // Backend order_by is: Application.sla_risk_score.desc(), so querying without status
        // returns high-risk applications first!
      }

      const res = await getApplications(params);
      setAppsData(res || { total_records: 0, items: [] });
    } catch (err) {
      setError(err.message || 'Failed to retrieve at-risk applications.');
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, debouncedSearch, riskFilter]);

  useEffect(() => {
    fetchAtRiskApps();
  }, [fetchAtRiskApps]);

  const totalPages = Math.max(1, Math.ceil((appsData?.total_records || 0) / limit));

  return (
    <div
      className={`rounded-lg border border-synchro-border bg-synchro-container p-5 shadow-sm space-y-4 ${className}`}
      aria-label="At-risk and breached applications registry"
    >
      {/* Table Control Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-synchro-border gap-3">
        <div>
          <h3 className="text-base font-semibold text-synchro-textMain">
            At-Risk & Breached Applications Register
          </h3>
          <p className="text-xs text-synchro-textMuted font-mono">
            {appsData?.total_records || 0} total cases sorted by deterministic risk score
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Risk Filter Buttons */}
          <div className="inline-flex rounded-lg p-0.5 bg-synchro-card border border-synchro-border text-xs font-mono">
            <button
              type="button"
              onClick={() => {
                setRiskFilter('ALL_RISK');
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded transition-colors ${
                riskFilter === 'ALL_RISK'
                  ? 'bg-synchro-cyan text-synchro-bg font-bold'
                  : 'text-synchro-textMuted hover:text-synchro-textMain'
              }`}
            >
              All (Risk First)
            </button>
            <button
              type="button"
              onClick={() => {
                setRiskFilter('BREACHED');
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded transition-colors ${
                riskFilter === 'BREACHED'
                  ? 'bg-synchro-rose text-synchro-bg font-bold'
                  : 'text-synchro-textMuted hover:text-synchro-textMain'
              }`}
            >
              Breached
            </button>
            <button
              type="button"
              onClick={() => {
                setRiskFilter('AT_RISK');
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded transition-colors ${
                riskFilter === 'AT_RISK'
                  ? 'bg-synchro-amber text-synchro-bg font-bold'
                  : 'text-synchro-textMuted hover:text-synchro-textMain'
              }`}
            >
              At Risk
            </button>
          </div>

          <button
            type="button"
            onClick={fetchAtRiskApps}
            disabled={isLoading}
            className="p-1.5 rounded bg-synchro-card text-synchro-textDim hover:text-synchro-textMain border border-synchro-border hover:bg-synchro-elevated transition-colors disabled:opacity-50"
            aria-label="Refresh applications table"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="relative">
        <label htmlFor="sla-app-search" className="sr-only">
          Search at-risk applications
        </label>
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-synchro-textDim">
          <Search className="w-4 h-4" />
        </div>
        <input
          id="sla-app-search"
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Filter by Reference ID, citizen alias, or service title..."
          className="w-full pl-9 pr-4 py-2 rounded bg-synchro-card border border-synchro-border text-xs font-mono text-synchro-textMain placeholder-synchro-textDim focus:border-synchro-cyan focus-visible:ring-1 focus-visible:ring-synchro-cyan focus:outline-none transition-colors"
        />
      </div>

      {/* Error state */}
      {error && (
        <ErrorBanner
          message={error}
          onRetry={fetchAtRiskApps}
        />
      )}

      {/* Loading state */}
      {isLoading ? (
        <div className="py-12">
          <LoadingSpinner label="Loading at-risk dossiers..." size="md" />
        </div>
      ) : appsData?.items?.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="No Matching Applications Found"
          description="Try adjusting your search criteria or filter options."
          actionLabel="Reset Search"
          onAction={() => {
            setSearchTerm('');
            setRiskFilter('ALL_RISK');
            setPage(1);
          }}
        />
      ) : (
        /* Table of Applications */
        <div className="overflow-x-auto rounded border border-synchro-border bg-synchro-card">
          <table className="w-full text-left text-xs font-mono" role="table">
            <thead className="bg-synchro-subtle border-b border-synchro-border text-synchro-textDim uppercase tracking-wider text-[11px]">
              <tr>
                <th scope="col" className="px-4 py-3">Reference / ID</th>
                <th scope="col" className="px-4 py-3">Service & Dept</th>
                <th scope="col" className="px-4 py-3">Current Stage</th>
                <th scope="col" className="px-4 py-3 text-center">Risk Score</th>
                <th scope="col" className="px-4 py-3">SLA Remaining</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-synchro-border/60">
              {appsData.items.map((app) => {
                const isSelected = selectedDossierId === app.id || selectedDossierId === app.reference_id;
                const isBreached = app.status === 'BREACHED' || (app.sla_risk_score || 0) >= 85;
                const isAtRisk = app.status === 'AT_RISK' || ((app.sla_risk_score || 0) >= 65 && !isBreached);

                let scoreColor = 'bg-synchro-cyan/15 text-synchro-cyan border-synchro-cyan/30';
                if (isBreached) {
                  scoreColor = 'bg-synchro-rose/15 text-synchro-rose border-synchro-rose/30';
                } else if (isAtRisk) {
                  scoreColor = 'bg-synchro-amber/15 text-synchro-amber border-synchro-amber/30';
                }

                return (
                  <tr
                    key={app.id}
                    className={`transition-colors hover:bg-synchro-elevated ${
                      isSelected ? 'bg-synchro-cyan/10 border-l-2 border-l-synchro-cyan' : ''
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="font-bold text-synchro-cyan">{app.reference_id || app.id}</div>
                      <div className="text-[10px] text-synchro-textDim truncate max-w-[150px]">
                        {app.applicant_alias || app.id}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="font-sans font-medium text-synchro-textMain line-clamp-1" title={app.service_type}>
                        {app.service_type}
                      </div>
                      <div className="text-[10px] text-synchro-textMuted">
                        {app.department_name || app.department_id}
                      </div>
                    </td>

                    <td className="px-4 py-3 text-synchro-textMuted">
                      {app.current_stage}
                    </td>

                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded font-bold border ${scoreColor}`}>
                        {app.sla_risk_score}/100
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      {(() => {
                        const timeText = app.time_remaining_formatted || app.time_remaining || 'In Progress';
                        const isOverdue = timeText.includes('overdue');
                        return (
                          <span className={isOverdue ? 'text-synchro-rose font-semibold' : 'text-synchro-textMuted'}>
                            {timeText}
                          </span>
                        );
                      })()}
                    </td>

                    <td className="px-4 py-3">
                      <StatusBadge status={app.status} label={app.status} />
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {onSelectDossier && (
                          <button
                            type="button"
                            onClick={() => onSelectDossier(app)}
                            className="px-2 py-1 rounded text-[11px] font-mono bg-synchro-container text-synchro-cyan border border-synchro-border hover:bg-synchro-elevated hover:border-synchro-cyan transition-colors"
                            aria-label={`Inspect risk factors for ${app.reference_id || app.id}`}
                          >
                            Inspect
                          </button>
                        )}
                        {onOpenDossierModal && (
                          <button
                            type="button"
                            onClick={() => onOpenDossierModal(app.id)}
                            className="p-1 rounded text-synchro-textDim hover:text-synchro-textMain hover:bg-synchro-container transition-colors"
                            aria-label={`View dossier modal for ${app.reference_id || app.id}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-synchro-border/70 text-xs font-mono">
        <div className="text-synchro-textDim">
          Page {page} of {totalPages} ({appsData?.total_records || 0} total)
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={ChevronLeft}
            disabled={page <= 1 || isLoading}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            aria-label="Previous page"
          >
            Prev
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= totalPages || isLoading}
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            aria-label="Next page"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
