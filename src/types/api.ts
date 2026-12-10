export interface BackendHealthResponse {
  status?: string;
  ok?: boolean;
  service?: string;
  bank_tenant?: string;
  version?: string;
  environment?: string;
  env?: string;
  uptime_seconds?: number;
  ruleset_version?: string;
  timestamp?: string;
  latency_ms?: number;
  checks?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface HealthProbeMeasurement {
  id: string;
  checkedAt: string;
  available: boolean;
  latencyMs: number | null;
  statusText: string;
  httpStatus?: number;
  errorMessage?: string;
  payload?: BackendHealthResponse;
}

export interface ClientRequestErrorRecord {
  id: string;
  timestamp: string;
  endpoint: string;
  statusCode: string;
  detail: string;
}

export interface AppSettings {
  apiBaseUrlOverride: string;
  timeoutMs: number;
  healthPollIntervalMs: number;
  demoModeEnabled: boolean;
  animationsEnabled: boolean;
  reducedMotion: boolean;
  operatorName: string;
  operatorRole: string;
}
