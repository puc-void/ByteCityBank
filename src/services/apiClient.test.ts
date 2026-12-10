import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPresetForEventType } from '@/mocks/demoEvents';
import { ApiClientError } from '@/services/apiClient';
import { submitDecisionEvent } from '@/services/decisionService';
import { fetchBackendHealth } from '@/services/healthService';

describe('Night Watch API client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports unconfigured state when base URL is empty', async () => {
    const probe = await fetchBackendHealth('', 3000);
    expect(probe.available).toBe(false);
    expect(probe.statusText).toBe('NOT CONFIGURED');
  });

  it('handles successful GET /health response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ status: 'operational', version: '2.14.3', environment: 'production-sim' }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      ),
    );

    const probe = await fetchBackendHealth('https://engine.nightwatch.test', 3000);
    expect(probe.available).toBe(true);
    expect(probe.statusText).toBe('OPERATIONAL');
    expect(probe.payload?.version).toBe('2.14.3');
  });

  it('surfaces HTTP 409 errors from POST /decide without fabricating success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: 'Duplicate sequence number for session' }), {
          status: 409,
          statusText: 'Conflict',
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    const event = getPresetForEventType('TRANSFER', 'S-409', 1);
    await expect(
      submitDecisionEvent(event, 'https://engine.nightwatch.test', 3000),
    ).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 409,
      code: 'HTTP_ERROR',
      message: 'Duplicate sequence number for session',
    });
  });

  it('handles network failures cleanly', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const event = getPresetForEventType('LOGIN', 'S-NET', 1);

    try {
      await submitDecisionEvent(event, 'https://engine.nightwatch.test', 3000);
      expect.unreachable('Expected ApiClientError');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiClientError);
      expect((err as ApiClientError).code).toBe('NETWORK_ERROR');
    }
  });
});
