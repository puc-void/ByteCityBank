import { z } from 'zod';
import { EVENT_TYPES } from '@/types/events';

export const baseEventSchema = z
  .object({
    session_id: z.string().min(1, 'session_id is required'),
    seq: z.number().int().nonnegative('seq must be a non-negative integer'),
    type: z.enum(EVENT_TYPES, {
      errorMap: () => ({ message: `type must be one of: ${EVENT_TYPES.join(', ')}` }),
    }),
    ts: z.string().min(1, 'ts (ISO-8601 timestamp) is required'),
    received_at: z.string().optional(),
  })
  .passthrough();

export const analystNotesSchema = z.object({
  notes: z.string().max(400, 'Notes must be 400 characters or fewer').optional(),
});

export const settingsFormSchema = z.object({
  apiBaseUrlOverride: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^https?:\/\/.+/i.test(val),
      'Must be empty or a valid http:// or https:// URL',
    ),
  timeoutMs: z.coerce.number().int().min(1000).max(60000),
  healthPollIntervalMs: z.coerce.number().int().min(5000).max(300000),
  demoModeEnabled: z.boolean(),
  animationsEnabled: z.boolean(),
  reducedMotion: z.boolean(),
  operatorName: z.string().trim().min(2).max(80),
  operatorRole: z.string().trim().min(2).max(80),
});

export interface JsonValidationResult {
  valid: boolean;
  parsed?: Record<string, unknown>;
  errors: string[];
}

export function validateEventJsonString(rawJson: string): JsonValidationResult {
  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(rawJson);
  } catch (err) {
    return {
      valid: false,
      errors: [err instanceof Error ? `JSON syntax error: ${err.message}` : 'Invalid JSON syntax'],
    };
  }

  if (!parsedUnknown || typeof parsedUnknown !== 'object' || Array.isArray(parsedUnknown)) {
    return {
      valid: false,
      errors: ['Payload must be a JSON object'],
    };
  }

  const parsedObj = parsedUnknown as Record<string, unknown>;
  const errors: string[] = [];

  const result = baseEventSchema.safeParse(parsedObj);
  if (!result.success) {
    for (const issue of result.error.issues) {
      errors.push(`${issue.path.join('.') || 'payload'}: ${issue.message}`);
    }
  }

  const eventType = parsedObj.type;
  if (eventType === 'ANALYST_VERDICT') {
    if (typeof parsedObj.ref_seq !== 'number') {
      errors.push('ref_seq: numeric sequence reference is required for ANALYST_VERDICT');
    }
    if (parsedObj.verdict !== 'FRAUD' && parsedObj.verdict !== 'LEGIT') {
      errors.push('verdict: must be "FRAUD" or "LEGIT" for ANALYST_VERDICT');
    }
  }

  if (
    eventType === 'TRANSFER' ||
    eventType === 'MFS_CASHOUT' ||
    eventType === 'CARD_TXN' ||
    eventType === 'BILL_PAY' ||
    eventType === 'SALARY_CREDIT' ||
    eventType === 'REMITTANCE_IN'
  ) {
    if (typeof parsedObj.amount !== 'number' || parsedObj.amount <= 0) {
      errors.push(`amount: positive numeric amount is required for ${String(eventType)}`);
    }
    if (typeof parsedObj.account_id !== 'string' || !parsedObj.account_id.trim()) {
      errors.push(`account_id: account identifier is required for ${String(eventType)}`);
    }
  }

  if (eventType === 'RULES_UPDATE') {
    if (!parsedObj.ruleset || typeof parsedObj.ruleset !== 'object') {
      errors.push('ruleset: ruleset object is required for RULES_UPDATE');
    }
  }

  if (errors.length > 0) {
    return { valid: false, parsed: parsedObj, errors };
  }

  return { valid: true, parsed: parsedObj, errors: [] };
}
