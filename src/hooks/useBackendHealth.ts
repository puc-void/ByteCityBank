import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchBackendHealth } from '@/services/healthService';
import { useObservationStore } from '@/store/observationStore';
import { useSessionStore } from '@/store/sessionStore';
import type { HealthProbeMeasurement } from '@/types/api';
import { resolveEffectiveApiBaseUrl } from '@/utils/config';

export function useBackendHealth() {
  const settings = useSessionStore((s) => s.settings);
  const healthHistory = useObservationStore((s) => s.healthHistory);
  const clientErrors = useObservationStore((s) => s.clientErrors);
  const recordHealthProbe = useObservationStore((s) => s.recordHealthProbe);
  const logClientError = useObservationStore((s) => s.logClientError);
  const clearClientErrors = useObservationStore((s) => s.clearClientErrors);

  const effectiveBaseUrl = useMemo(() => resolveEffectiveApiBaseUrl(settings), [settings]);

  const healthQuery = useQuery<HealthProbeMeasurement, Error>({
    queryKey: ['nightwatch-health-vc', effectiveBaseUrl, settings.timeoutMs],
    queryFn: ({ signal }) => fetchBackendHealth(effectiveBaseUrl, settings.timeoutMs, signal),
    refetchInterval: settings.healthPollIntervalMs,
    refetchOnWindowFocus: false,
    retry: false,
  });

  useEffect(() => {
    const probe = healthQuery.data;
    if (!probe) return;
    recordHealthProbe(probe);
    if (!probe.available && effectiveBaseUrl) {
      logClientError({
        endpoint: 'GET /health',
        statusCode: probe.httpStatus ? String(probe.httpStatus) : probe.statusText,
        detail: probe.errorMessage ?? 'GET /health probe failed',
      });
    }
  }, [healthQuery.data, effectiveBaseUrl, recordHealthProbe, logClientError]);

  const lastSuccessfulHealthAt = useMemo(() => {
    for (let i = healthHistory.length - 1; i >= 0; i -= 1) {
      if (healthHistory[i]?.available) return healthHistory[i].checkedAt;
    }
    return null;
  }, [healthHistory]);

  return {
    healthQuery,
    currentProbe: healthQuery.data,
    healthHistory,
    lastSuccessfulHealthAt,
    clientErrors,
    clearClientErrors,
    effectiveBaseUrl,
  };
}
