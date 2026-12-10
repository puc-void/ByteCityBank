import { describe, expect, it } from 'vitest';
import { EVENT_TEMPLATE_PRESETS, getPresetForEventType } from '@/mocks/demoEvents';
import { EVENT_TYPES } from '@/types/events';
import { validateEventJsonString } from '@/utils/jsonValidation';

describe('Night Watch official event schemas & presets', () => {
  it('provides valid payloads for all 15 official event types', () => {
    expect(EVENT_TEMPLATE_PRESETS).toHaveLength(15);

    for (const eventType of EVENT_TYPES) {
      const payload = getPresetForEventType(eventType, 'SES-TEST-01', 1);
      const validation = validateEventJsonString(JSON.stringify(payload));
      expect(
        validation.valid,
        `Preset for ${eventType} failed: ${validation.errors.join('; ')}`,
      ).toBe(true);
    }
  });

  it('rejects invalid JSON syntax', () => {
    const res = validateEventJsonString('{ "session_id": "S1", ');
    expect(res.valid).toBe(false);
    expect(res.errors[0]).toMatch(/JSON syntax error/i);
  });

  it('rejects ANALYST_VERDICT missing ref_seq or invalid verdict', () => {
    const res = validateEventJsonString(
      JSON.stringify({
        session_id: 'S1',
        seq: 2,
        type: 'ANALYST_VERDICT',
        ts: new Date().toISOString(),
        verdict: 'UNKNOWN',
      }),
    );
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('ref_seq'))).toBe(true);
    expect(res.errors.some((e) => e.includes('verdict'))).toBe(true);
  });
});
