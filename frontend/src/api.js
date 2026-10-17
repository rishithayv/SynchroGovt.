/**
 * SynchroGov Unified API Client
 *
 * Maps 1:1 to the modular FastAPI REST endpoints implemented in Increment 3.
 * Base URL configurable via REACT_APP_BACKEND_URL (defaults to http://localhost:8000/api/v1).
 */

import axios from 'axios';

const BASE_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000/api/v1';

// Base Axios instance with strict 10s timeout and json headers
export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Normalizes Axios errors into a consistent structured error object.
 * Avoids leaking raw stack traces or sensitive credentials.
 */
export function normalizeApiError(error) {
  if (error.response) {
    // Backend returned a structured HTTP error (4xx / 5xx)
    const detail = error.response.data?.detail;
    let message = 'An unexpected server error occurred.';

    if (typeof detail === 'string') {
      message = detail;
    } else if (Array.isArray(detail)) {
      // Pydantic validation error array
      message = detail.map((err) => `${err.loc?.slice(-1)[0] || 'field'}: ${err.msg}`).join(', ');
    } else if (error.response.data?.message) {
      message = error.response.data.message;
    }

    return {
      message,
      status: error.response.status,
      isNetworkError: false,
      code: error.code || 'HTTP_ERROR',
    };
  } else if (error.request) {
    // Network error or timeout (no response received)
    return {
      message: 'Unable to reach SynchroGov backend at ' + BASE_URL + '. Check if server is running on port 8000.',
      status: 0,
      isNetworkError: true,
      code: error.code || 'NETWORK_ERROR',
    };
  } else {
    // Client configuration error
    return {
      message: error.message || 'An unknown client error occurred.',
      status: -1,
      isNetworkError: false,
      code: 'CLIENT_ERROR',
    };
  }
}

// -----------------------------------------------------------------------------
// 1. Overview Endpoints (/api/v1/overview)
// -----------------------------------------------------------------------------

/**
 * Fetches executive overview platform stats.
 * GET /api/v1/overview/stats
 */
export async function getOverviewStats() {
  try {
    const res = await apiClient.get('/overview/stats');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

/**
 * Fetches workload and capacity metrics for all 4 civic departments.
 * GET /api/v1/overview/department-workload
 */
export async function getDepartmentWorkload() {
  try {
    const res = await apiClient.get('/overview/department-workload');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

// -----------------------------------------------------------------------------
// 2. Application Management Endpoints (/api/v1/applications)
// -----------------------------------------------------------------------------

/**
 * Fetches paginated, filterable civic applications list.
 * GET /api/v1/applications
 */
export async function getApplications(params = {}) {
  try {
    const res = await apiClient.get('/applications', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

/**
 * Fetches complete application dossier details with stages and audit history.
 * GET /api/v1/applications/{id}/dossier
 */
export async function getApplicationDossier(id) {
  try {
    const res = await apiClient.get(`/applications/${encodeURIComponent(id)}/dossier`);
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

/**
 * Triggers automated priority re-ranking for an active application dossier.
 * POST /api/v1/applications/{id}/expedite
 */
export async function expediteApplication(id) {
  try {
    const res = await apiClient.post(`/applications/${encodeURIComponent(id)}/expedite`);
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

// -----------------------------------------------------------------------------
// 3. Citizen Tracking & Public Intake (/api/v1/citizen)
// -----------------------------------------------------------------------------

/**
 * Fetches public non-PII tracking record by reference ID.
 * GET /api/v1/citizen/track/{reference_id}
 */
export async function trackCitizenApplication(referenceId) {
  try {
    const res = await apiClient.get(`/citizen/track/${encodeURIComponent(referenceId)}`);
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

/**
 * Simulates a synthetic citizen service intake (zero PII).
 * POST /api/v1/citizen/simulate-submission
 */
export async function simulateCitizenSubmission(submissionData) {
  try {
    const res = await apiClient.post('/citizen/simulate-submission', submissionData);
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

// -----------------------------------------------------------------------------
// 4. SLA Intelligence & Analytics (/api/v1/sla)
// -----------------------------------------------------------------------------

/**
 * Fetches SLA Intelligence dwell latency pipeline and explainable risk dossiers.
 * GET /api/v1/sla/intelligence
 */
export async function getSlaIntelligence() {
  try {
    const res = await apiClient.get('/sla/intelligence');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

// -----------------------------------------------------------------------------
// 5. System Health & Self-Healing (/api/v1/health)
// -----------------------------------------------------------------------------

/**
 * Fetches local node hardware telemetry and recent incident history.
 * GET /api/v1/health/telemetry
 */
export async function getHealthTelemetry() {
  try {
    const res = await apiClient.get('/health/telemetry');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

/**
 * Triggers an intentional synthetic deadlock or WAL sync jitter in isolated harness.
 * POST /api/v1/health/trigger-synthetic-fault
 */
export async function triggerSyntheticFault(faultType = 'WORKER_THREAD_DEADLOCK') {
  try {
    const res = await apiClient.post('/health/trigger-synthetic-fault', { fault_type: faultType });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

// -----------------------------------------------------------------------------
// 6. Governance & Audit Ledger (/api/v1/audit)
// -----------------------------------------------------------------------------

/**
 * Fetches paginated immutable audit ledger entries with hash chain state.
 * GET /api/v1/audit/logs
 */
export async function getAuditLogs(params = {}) {
  try {
    const res = await apiClient.get('/audit/logs', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

/**
 * Performs cryptographic SHA-256 hash chain verification across the entire audit ledger.
 * GET /api/v1/audit/verify
 */
export async function verifyAuditChain() {
  try {
    const res = await apiClient.get('/audit/verify');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}


// -----------------------------------------------------------------------------
// 7. Legacy Day 1 Intake Endpoint Compatibility
// -----------------------------------------------------------------------------

/**
 * Legacy intake method preserved for Day 1 backward compatibility.
 * Calls root POST /applications or /api/v1/citizen/simulate-submission.
 */
export async function createApplicationLegacy({ citizen_id, service_type = 'INCOME_CERTIFICATE' }) {
  try {
    // Derive root API URL by stripping /api/v1 prefix if present
    const rootUrl = BASE_URL.replace(/\/api\/v1\/?$/, '');
    const res = await axios.post(
      `${rootUrl}/applications`,
      {
        citizen_id,
        service_type,
      },
      { timeout: 10000 }
    );
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}
