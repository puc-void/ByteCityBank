import { ApiClientError, apiRequest } from '@/services/apiClient';
import type { BackendHealthResponse, HealthProbeMeasurement } from '@/types/api';

export async function fetchBackendHealth(
  baseUrl: string,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<HealthProbeMeasurement> {
  const checkedAt = new Date().toISOString();
  const id = `probe-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  try {
    const { data, status, latencyMs } = await apiRequest<BackendHealthResponse>({
      baseUrl,
      timeoutMs,
      method: 'GET',
      path: '/health',
      signal,
    });

    const rawStatus =
      typeof data?.status === 'string'
        ? data.status.toUpperCase()
        : data?.ok === true
          ? 'OPERATIONAL'
          : 'CONNECTED';

    return {
      id,
      checkedAt,
      available: true,
      latencyMs,
      statusText: rawStatus,
      httpStatus: status,
      payload: data,
    };
  } catch (err) {
    if (err instanceof ApiClientError) {
      return {
        id,
        checkedAt,
        available: false,
        latencyMs: err.latencyMs || null,
        statusText:
          err.code === 'UNCONFIGURED'
            ? 'NOT CONFIGURED'
            : err.code === 'TIMEOUT'
              ? 'TIMEOUT'
              : 'UNAVAILABLE',
        httpStatus: err.status || undefined,
        errorMessage: err.message,
      };
    }
    return {
      id,
      checkedAt,
      available: false,
      latencyMs: null,
      statusText: 'UNAVAILABLE',
      errorMessage: err instanceof Error ? err.message : 'Unknown health check failure',
    };
  }
}
