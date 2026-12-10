import { normalizeBaseUrl } from '@/utils/config';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code:
    | 'UNCONFIGURED'
    | 'NETWORK_ERROR'
    | 'TIMEOUT'
    | 'INVALID_JSON'
    | 'HTTP_ERROR';
  readonly details?: unknown;
  readonly latencyMs: number;
  readonly endpoint: string;

  constructor(params: {
    message: string;
    endpoint: string;
    status?: number;
    code: ApiClientError['code'];
    details?: unknown;
    latencyMs?: number;
  }) {
    super(params.message);
    this.name = 'ApiClientError';
    this.endpoint = params.endpoint;
    this.status = params.status ?? 0;
    this.code = params.code;
    this.details = params.details;
    this.latencyMs = params.latencyMs ?? 0;
  }
}

export interface ApiRequestConfig {
  baseUrl: string;
  timeoutMs: number;
  method: 'GET' | 'POST';
  path: string;
  body?: unknown;
  signal?: AbortSignal;
}

export async function apiRequest<T>(config: ApiRequestConfig): Promise<{
  data: T;
  status: number;
  latencyMs: number;
}> {
  const baseUrl = normalizeBaseUrl(config.baseUrl);
  const path = config.path.startsWith('/') ? config.path : `/${config.path}`;
  const endpointLabel = `${config.method} ${path}`;

  if (!baseUrl) {
    throw new ApiClientError({
      code: 'UNCONFIGURED',
      endpoint: endpointLabel,
      message: 'Backend base URL is not configured (VITE_API_BASE_URL is empty).',
    });
  }

  const targetUrl = `${baseUrl}${path}`;
  const controller = new AbortController();
  const startedAt = performance.now();
  const timer = globalThis.setTimeout(() => controller.abort(), config.timeoutMs);

  const forwardAbort = () => controller.abort();
  if (config.signal) {
    if (config.signal.aborted) controller.abort();
    else config.signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    const response = await fetch(targetUrl, {
      method: config.method,
      headers: {
        Accept: 'application/json',
        ...(config.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: config.body !== undefined ? JSON.stringify(config.body) : undefined,
      signal: controller.signal,
    });

    const latencyMs = Math.round(performance.now() - startedAt);
    const rawText = await response.text();

    let parsedBody: unknown = null;
    if (rawText.trim().length > 0) {
      try {
        parsedBody = JSON.parse(rawText);
      } catch {
        if (!response.ok) {
          throw new ApiClientError({
            code: 'HTTP_ERROR',
            endpoint: endpointLabel,
            status: response.status,
            message: `HTTP ${response.status} ${response.statusText}`,
            details: rawText.slice(0, 500),
            latencyMs,
          });
        }
        throw new ApiClientError({
          code: 'INVALID_JSON',
          endpoint: endpointLabel,
          status: response.status,
          message: 'Backend returned malformed JSON response.',
          details: rawText.slice(0, 500),
          latencyMs,
        });
      }
    }

    if (!response.ok) {
      const detailMessage =
        extractErrorDetail(parsedBody) ?? `HTTP ${response.status} ${response.statusText}`;
      throw new ApiClientError({
        code: 'HTTP_ERROR',
        endpoint: endpointLabel,
        status: response.status,
        message: detailMessage,
        details: parsedBody,
        latencyMs,
      });
    }

    return {
      data: parsedBody as T,
      status: response.status,
      latencyMs,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - startedAt);
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiClientError({
        code: 'TIMEOUT',
        endpoint: endpointLabel,
        message: `Client AbortError: ${endpointLabel} exceeded ${config.timeoutMs}ms timeout`,
        latencyMs,
      });
    }
    throw new ApiClientError({
      code: 'NETWORK_ERROR',
      endpoint: endpointLabel,
      message:
        err instanceof Error
          ? `Network error reaching ${endpointLabel} (${err.message})`
          : `Unable to reach Night Watch backend (${endpointLabel})`,
      latencyMs,
    });
  } finally {
    globalThis.clearTimeout(timer);
    if (config.signal) {
      config.signal.removeEventListener('abort', forwardAbort);
    }
  }
}

function extractErrorDetail(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Record<string, unknown>;
  if (typeof obj.detail === 'string') return obj.detail;
  if (typeof obj.message === 'string') return obj.message;
  if (typeof obj.error === 'string') return obj.error;
  if (Array.isArray(obj.detail)) {
    return obj.detail
      .map((item) => {
        if (item && typeof item === 'object') {
          const rec = item as Record<string, unknown>;
          const loc = Array.isArray(rec.loc) ? rec.loc.join('.') : '';
          return loc
            ? `${loc}: ${String(rec.msg ?? 'validation error')}`
            : String(rec.msg ?? JSON.stringify(item));
        }
        return String(item);
      })
      .join('; ');
  }
  return null;
}
