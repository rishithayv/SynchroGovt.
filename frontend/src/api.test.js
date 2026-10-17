import axios from 'axios';
import {
  apiClient,
  normalizeApiError,
  getOverviewStats,
  getDepartmentWorkload,
  getApplications,
  getApplicationDossier,
  expediteApplication,
  trackCitizenApplication,
  simulateCitizenSubmission,
  getSlaIntelligence,
  getHealthTelemetry,
  triggerSyntheticFault,
  getAuditLogs,
  verifyAuditChain,
  createApplicationLegacy,
} from './api';


// Mock axios instance methods
jest.mock('axios', () => {
  const mAxiosInstance = {
    get: jest.fn(),
    post: jest.fn(),
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
    defaults: {
      baseURL: 'http://localhost:8000/api/v1',
      timeout: 10000,
      headers: { 'Content-Type': 'application/json' },
    },
  };
  return {
    create: jest.fn(() => mAxiosInstance),
    post: jest.fn(),
    get: jest.fn(),
  };
});

describe('SynchroGov Unified API Client', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Configuration & Error Normalization', () => {
    test('apiClient has correct base URL and timeout', () => {
      expect(apiClient.defaults.timeout).toBe(10000);
      expect(apiClient.defaults.headers['Content-Type']).toBe('application/json');
    });

    test('normalizes standard FastAPI string error response', () => {
      const error = {
        response: {
          status: 404,
          data: { detail: 'Application record not found.' },
        },
      };
      const normalized = normalizeApiError(error);
      expect(normalized.status).toBe(404);
      expect(normalized.message).toBe('Application record not found.');
      expect(normalized.isNetworkError).toBe(false);
    });

    test('normalizes Pydantic array validation errors', () => {
      const error = {
        response: {
          status: 422,
          data: {
            detail: [
              { loc: ['body', 'service_type'], msg: 'field required' },
              { loc: ['body', 'citizen_id'], msg: 'invalid format' },
            ],
          },
        },
      };
      const normalized = normalizeApiError(error);
      expect(normalized.status).toBe(422);
      expect(normalized.message).toContain('service_type: field required');
      expect(normalized.message).toContain('citizen_id: invalid format');
    });

    test('normalizes network errors gracefully without crashing', () => {
      const error = {
        request: {},
        code: 'ECONNREFUSED',
      };
      const normalized = normalizeApiError(error);
      expect(normalized.status).toBe(0);
      expect(normalized.isNetworkError).toBe(true);
      expect(normalized.message).toContain('Unable to reach SynchroGov backend');
    });
  });

  describe('Endpoint Routings and Parameter Bindings', () => {
    test('getOverviewStats calls GET /overview/stats', async () => {
      apiClient.get.mockResolvedValueOnce({ data: { total_applications: 3142 } });
      const data = await getOverviewStats();
      expect(apiClient.get).toHaveBeenCalledWith('/overview/stats');
      expect(data.total_applications).toBe(3142);
    });

    test('getDepartmentWorkload calls GET /overview/department-workload', async () => {
      apiClient.get.mockResolvedValueOnce({ data: [{ department_code: 'REV' }] });
      const data = await getDepartmentWorkload();
      expect(apiClient.get).toHaveBeenCalledWith('/overview/department-workload');
      expect(data).toHaveLength(1);
    });

    test('getApplications forwards query filters', async () => {
      apiClient.get.mockResolvedValueOnce({ data: { items: [], total: 0 } });
      const params = { department: 'REV', page: 2, limit: 10 };
      await getApplications(params);
      expect(apiClient.get).toHaveBeenCalledWith('/applications', { params });
    });

    test('getApplicationDossier encodes path parameter', async () => {
      apiClient.get.mockResolvedValueOnce({ data: { application_id: 'APP-99' } });
      await getApplicationDossier('APP-99');
      expect(apiClient.get).toHaveBeenCalledWith('/applications/APP-99/dossier');
    });

    test('expediteApplication calls POST /applications/:id/expedite', async () => {
      apiClient.post.mockResolvedValueOnce({ data: { success: true } });
      await expediteApplication('APP-101');
      expect(apiClient.post).toHaveBeenCalledWith('/applications/APP-101/expedite');
    });

    test('trackCitizenApplication encodes reference ID', async () => {
      apiClient.get.mockResolvedValueOnce({ data: { reference_id: 'REF-XYZ' } });
      await trackCitizenApplication('REF-XYZ');
      expect(apiClient.get).toHaveBeenCalledWith('/citizen/track/REF-XYZ');
    });

    test('simulateCitizenSubmission posts synthetic payload', async () => {
      const payload = { service_type: 'INCOME_CERTIFICATE' };
      apiClient.post.mockResolvedValueOnce({ data: { id: 'APP-NEW' } });
      await simulateCitizenSubmission(payload);
      expect(apiClient.post).toHaveBeenCalledWith('/citizen/simulate-submission', payload);
    });

    test('getSlaIntelligence calls GET /sla/intelligence', async () => {
      apiClient.get.mockResolvedValueOnce({ data: { average_sla_risk: 42.1 } });
      const data = await getSlaIntelligence();
      expect(apiClient.get).toHaveBeenCalledWith('/sla/intelligence');
      expect(data.average_sla_risk).toBe(42.1);
    });

    test('getHealthTelemetry calls GET /health/telemetry', async () => {
      apiClient.get.mockResolvedValueOnce({ data: { status: 'HEALTHY' } });
      const data = await getHealthTelemetry();
      expect(apiClient.get).toHaveBeenCalledWith('/health/telemetry');
      expect(data.status).toBe('HEALTHY');
    });

    test('triggerSyntheticFault posts fault_type to /health/trigger-synthetic-fault', async () => {
      apiClient.post.mockResolvedValueOnce({ data: { simulated: true } });
      await triggerSyntheticFault('WORKER_THREAD_DEADLOCK');
      expect(apiClient.post).toHaveBeenCalledWith('/health/trigger-synthetic-fault', {
        fault_type: 'WORKER_THREAD_DEADLOCK',
      });
    });

    test('getAuditLogs forwards pagination query to /audit/logs', async () => {
      apiClient.get.mockResolvedValueOnce({ data: { items: [], total: 1420 } });
      await getAuditLogs({ limit: 50 });
      expect(apiClient.get).toHaveBeenCalledWith('/audit/logs', { params: { limit: 50 } });
    });

    test('verifyAuditChain calls GET /audit/verify', async () => {
      apiClient.get.mockResolvedValueOnce({
        data: { is_intact: true, status: 'VERIFIED_INTACT', verified_records: 1420 },
      });
      const data = await verifyAuditChain();
      expect(apiClient.get).toHaveBeenCalledWith('/audit/verify');
      expect(data.is_intact).toBe(true);
      expect(data.status).toBe('VERIFIED_INTACT');
    });


    test('createApplicationLegacy posts to root /applications', async () => {
      axios.post.mockResolvedValueOnce({ data: { id: 1, citizen_id: 'CTZ-123' } });
      const result = await createApplicationLegacy({ citizen_id: 'CTZ-123' });
      expect(axios.post).toHaveBeenCalledWith(
        'http://localhost:8000/applications',
        {
          citizen_id: 'CTZ-123',
          service_type: 'INCOME_CERTIFICATE',
        },
        { timeout: 10000 }
      );
      expect(result.id).toBe(1);
    });
  });
});
