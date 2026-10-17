import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Search,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
} from 'lucide-react';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorBanner from '../common/ErrorBanner';
import EmptyState from '../common/EmptyState';
import SyntheticEnvBanner from '../overview/SyntheticEnvBanner';
import ApplicationDossierModal from './ApplicationDossierModal';
import { getApplications } from '../../api';

/**
 * ApplicationsRegistry: Management portal for civic service dossiers.
 * Supports search, department/status filtering, real pagination, and expedite desk mutations.
 */
export default function ApplicationsRegistry({ className = '' }) {
  // Query state
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Data state
  const [appsData, setAppsData] = useState({ total_records: 0, items: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Active dossier modal
  const [activeDossierId, setActiveDossierId] = useState(null);
  const [isDossierOpen, setIsDossierOpen] = useState(false);
  const [notification, setNotification] = useState(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1); // Reset to page 1 on new search
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch applications
  const fetchApplications = useCallback(async () => {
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
      if (selectedStatus && selectedStatus !== 'ALL') {
        params.status = selectedStatus;
      }
      if (selectedDept && selectedDept !== 'ALL') {
        params.department = selectedDept;
      }

      const res = await getApplications(params);
      setAppsData(res || { total_records: 0, items: [] });
    } catch (err) {
      setError(err.message || 'Failed to retrieve applications.');
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, selectedStatus, selectedDept, page, limit]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Open dossier modal
  const handleOpenDossier = (id) => {
    setActiveDossierId(id);
    setIsDossierOpen(true);
  };

  // Close dossier modal
  const handleCloseDossier = () => {
    setIsDossierOpen(false);
    setActiveDossierId(null);
  };

  // Callback when an application is expedited in modal
  const handleApplicationExpedited = (result) => {
    setNotification(
      `Dossier ${result.application_id} priority successfully re-ranked to top of queue.`
    );
    fetchApplications();
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setSelectedStatus('ALL');
    setSelectedDept('ALL');
    setPage(1);
  };

  const totalRecords = appsData?.total_records || 0;
  const items = appsData?.items || [];
  const totalPages = Math.max(1, Math.ceil(totalRecords / limit));
  const hasActiveFilters = Boolean(searchTerm.trim() || selectedStatus !== 'ALL' || selectedDept !== 'ALL');

  return (
    <div className={`space-y-6 ${className}`} role="region" aria-label="Applications Registry">
      {/* 1. Synthetic Environment Disclaimer */}
      <SyntheticEnvBanner />

      {/* 2. Page Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-synchro-border gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded bg-synchro-card text-synchro-cyan border border-synchro-border">
            <FileText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-sans tracking-tight text-synchro-textMain">
              Applications Registry & Lifecycle Queue
            </h1>
            <p className="text-xs text-synchro-textMuted font-mono">
              Inspect citizen dossiers, monitor statutory SLA dwell times, and apply desk expedites
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchApplications}
            isLoading={isLoading}
            icon={RefreshCw}
            aria-label="Refresh application list"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* 3. Action Notification Banner (e.g. After Expedite) */}
      {notification && (
        <div
          className="p-3 rounded-lg bg-synchro-emerald/15 border border-synchro-emerald/40 text-synchro-emerald text-xs font-mono flex items-center justify-between gap-2"
          role="status"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notification}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="p-1 hover:text-synchro-textMain text-synchro-emerald/80"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4. Filter & Search Control Bar */}
      <div className="p-4 rounded-lg border border-synchro-border bg-synchro-container space-y-3 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          {/* Search Box */}
          <div className="lg:col-span-6 relative">
            <label htmlFor="app-search" className="sr-only">
              Search applications by ID, citizen alias, or service
            </label>
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-synchro-textDim">
              <Search className="w-4 h-4" aria-hidden="true" />
            </div>
            <input
              id="app-search"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by ID (e.g. APP-), alias, or service..."
              className="w-full pl-9 pr-8 py-2 rounded bg-synchro-card border border-synchro-border text-xs font-mono text-synchro-textMain placeholder-synchro-textDim focus:border-synchro-cyan focus-visible:ring-1 focus-visible:ring-synchro-cyan focus:outline-none transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-synchro-textDim hover:text-synchro-textMain"
                aria-label="Clear search query"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className="lg:col-span-3">
            <label htmlFor="app-status-filter" className="sr-only">
              Filter by Status
            </label>
            <select
              id="app-status-filter"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded bg-synchro-card border border-synchro-border text-xs font-mono text-synchro-textMain focus:border-synchro-cyan focus-visible:ring-1 focus-visible:ring-synchro-cyan focus:outline-none transition-colors"
            >
              <option value="ALL">All Statuses</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="AT_RISK">AT_RISK</option>
              <option value="BREACHED">BREACHED</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>

          {/* Department Filter */}
          <div className="lg:col-span-3">
            <label htmlFor="app-dept-filter" className="sr-only">
              Filter by Department
            </label>
            <select
              id="app-dept-filter"
              value={selectedDept}
              onChange={(e) => {
                setSelectedDept(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded bg-synchro-card border border-synchro-border text-xs font-mono text-synchro-textMain focus:border-synchro-cyan focus-visible:ring-1 focus-visible:ring-synchro-cyan focus:outline-none transition-colors"
            >
              <option value="ALL">All Departments</option>
              <option value="REV">REV — Department of Revenue</option>
              <option value="URB">URB — Urban Development & Permits</option>
              <option value="CIV">CIV — Civil Supplies & Welfare</option>
              <option value="ENG">ENG — Municipal Engineering</option>
            </select>
          </div>
        </div>

        {/* Active Filter Indicators */}
        {hasActiveFilters && (
          <div className="pt-2 border-t border-synchro-border/60 flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-synchro-textDim text-[11px]">Active Filters:</span>
              {searchTerm.trim() && (
                <span className="px-2 py-0.5 rounded bg-synchro-subtle border border-synchro-border text-synchro-cyan text-[11px]">
                  Query: "{searchTerm.trim()}"
                </span>
              )}
              {selectedStatus !== 'ALL' && (
                <span className="px-2 py-0.5 rounded bg-synchro-subtle border border-synchro-border text-synchro-amber text-[11px]">
                  Status: {selectedStatus}
                </span>
              )}
              {selectedDept !== 'ALL' && (
                <span className="px-2 py-0.5 rounded bg-synchro-subtle border border-synchro-border text-synchro-emerald text-[11px]">
                  Dept: {selectedDept}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-synchro-cyan hover:underline text-[11px]"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* 5. Main Content Area */}
      {isLoading ? (
        <div className="p-12 rounded-lg border border-synchro-border bg-synchro-container flex items-center justify-center">
          <LoadingSpinner label="Querying application registry..." size="lg" />
        </div>
      ) : error ? (
        <div className="p-6 rounded-lg border border-synchro-border bg-synchro-container">
          <ErrorBanner message={error} onRetry={fetchApplications} />
        </div>
      ) : items.length === 0 ? (
        <div className="p-8 rounded-lg border border-synchro-border bg-synchro-container">
          <EmptyState
            icon={FileText}
            title="No Matching Applications Found"
            description="No civic applications match the specified search term and filter criteria."
            actionLabel={hasActiveFilters ? 'Clear All Filters' : 'Refresh Queue'}
            onAction={hasActiveFilters ? handleResetFilters : fetchApplications}
          />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Applications Table */}
          <div className="overflow-x-auto rounded-lg border border-synchro-border bg-synchro-container shadow-sm">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-synchro-subtle border-b border-synchro-border text-synchro-textDim uppercase text-[10px]">
                <tr>
                  <th scope="col" className="px-4 py-3">Dossier ID</th>
                  <th scope="col" className="px-4 py-3">Citizen Ref</th>
                  <th scope="col" className="px-4 py-3">Service Stream</th>
                  <th scope="col" className="px-4 py-3">Dept</th>
                  <th scope="col" className="px-4 py-3">Current Stage</th>
                  <th scope="col" className="px-4 py-3">SLA Remaining</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Risk Score</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-synchro-border/50 text-synchro-textMain">
                {items.map((app) => {
                  const isBreached = app.status === 'BREACHED' || app.sla_risk_score >= 85;
                  const isAtRisk = app.status === 'AT_RISK' || (app.sla_risk_score >= 65 && !isBreached);

                  let riskBadgeColor = 'text-synchro-emerald bg-synchro-emerald/10 border-synchro-emerald/20';
                  if (isBreached) {
                    riskBadgeColor = 'text-synchro-rose bg-synchro-rose/10 border-synchro-rose/30 font-bold';
                  } else if (isAtRisk) {
                    riskBadgeColor = 'text-synchro-amber bg-synchro-amber/10 border-synchro-amber/30 font-bold';
                  }

                  return (
                    <tr
                      key={app.id}
                      onClick={() => handleOpenDossier(app.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleOpenDossier(app.id);
                        }
                      }}
                      tabIndex={0}
                      className="hover:bg-synchro-card/80 cursor-pointer transition-colors focus-visible:outline-none focus-visible:bg-synchro-card focus-visible:ring-1 focus-visible:ring-synchro-cyan"
                    >
                      <td className="px-4 py-3 text-synchro-cyan font-bold whitespace-nowrap">
                        {app.id}
                      </td>
                      <td className="px-4 py-3 text-synchro-textMuted whitespace-nowrap">
                        {app.applicant_alias}
                      </td>
                      <td className="px-4 py-3 font-sans font-medium text-synchro-textMain max-w-xs truncate" title={app.service_type}>
                        {app.service_type}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-synchro-card text-synchro-textMuted border border-synchro-border" title={app.department_name}>
                          {app.department_id}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-synchro-textMuted max-w-xs truncate" title={app.current_stage}>
                        {app.current_stage}
                      </td>
                      <td className="px-4 py-3 text-synchro-textMuted whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-synchro-textDim" aria-hidden="true" />
                          <span className={app.time_remaining_formatted.includes('overdue') ? 'text-synchro-rose font-bold' : ''}>
                            {app.time_remaining_formatted}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={app.status} label={app.status} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[11px] border ${riskBadgeColor}`}>
                          {app.sla_risk_score}/100
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Eye}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenDossier(app.id);
                          }}
                          aria-label={`View dossier for ${app.id}`}
                        >
                          Dossier
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 6. Pagination Footer */}
          <div className="p-3 rounded-lg border border-synchro-border bg-synchro-container flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
            <div className="text-synchro-textMuted">
              Showing{' '}
              <strong className="text-synchro-textMain">
                {Math.min(totalRecords, (page - 1) * limit + 1)}
              </strong>{' '}
              to{' '}
              <strong className="text-synchro-textMain">
                {Math.min(totalRecords, page * limit)}
              </strong>{' '}
              of <strong className="text-synchro-textMain">{totalRecords.toLocaleString()}</strong> records
            </div>

            <div className="flex items-center gap-4 self-end sm:self-auto">
              {/* Rows per page */}
              <div className="flex items-center gap-2">
                <label htmlFor="limit-select" className="text-synchro-textDim text-[11px]">
                  Rows:
                </label>
                <select
                  id="limit-select"
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  className="px-2 py-1 rounded bg-synchro-card border border-synchro-border text-xs font-mono text-synchro-textMain focus:outline-none focus:border-synchro-cyan"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>

              {/* Page navigation */}
              <div className="flex items-center gap-1.5">
                <span className="text-synchro-textMuted mr-1">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                  aria-label="Next page"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. Application Dossier Detail Drawer/Modal */}
      <ApplicationDossierModal
        applicationId={activeDossierId}
        isOpen={isDossierOpen}
        onClose={handleCloseDossier}
        onExpedited={handleApplicationExpedited}
      />
    </div>
  );
}
