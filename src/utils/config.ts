import type { AppSettings } from '@/types/api';

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function getEnvApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL;
  return typeof raw === 'string' ? normalizeBaseUrl(raw) : '';
}

export function getAppEnvironment(): string {
  const raw = import.meta.env.VITE_APP_ENV;
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim().toUpperCase();
  }
  return import.meta.env.DEV ? 'DEV-LOCAL' : 'PRODUCTION';
}

export function getDefaultTimeoutMs(): number {
  const raw = Number(import.meta.env.VITE_API_TIMEOUT_MS);
  if (Number.isFinite(raw) && raw >= 1000 && raw <= 60000) {
    return raw;
  }
  return 8000;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  apiBaseUrlOverride: '',
  timeoutMs: getDefaultTimeoutMs(),
  healthPollIntervalMs: 15000,
  demoModeEnabled: true,
  animationsEnabled: true,
  reducedMotion: false,
  operatorName: 'A. Rahman',
  operatorRole: 'SOC Fraud Analyst (Demo)',
};

export function resolveEffectiveApiBaseUrl(
  settings?: Pick<AppSettings, 'apiBaseUrlOverride'>,
): string {
  const override = settings?.apiBaseUrlOverride
    ? normalizeBaseUrl(settings.apiBaseUrlOverride)
    : '';
  return override || getEnvApiBaseUrl();
}
