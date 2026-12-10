import type { DecisionResponse } from '@/types/decisions';

export function sanitizeText(value: unknown, fallback = '—'): string {
  if (value === null || value === undefined) return fallback;
  const str = String(value).replace(/[\u0000-\u001F\u007F]/g, '').trim();
  return str.length > 0 ? str : fallback;
}

export function formatCurrency(amount: unknown, currency = 'USD'): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return '—';
  const cur = sanitizeText(currency, 'USD').toUpperCase();
  if (cur === 'BDT') {
    return `BDT ${amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: cur,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${cur} ${amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

export function extractReasonCodes(response: DecisionResponse): string[] {
  if (Array.isArray(response.reason_codes) && response.reason_codes.length > 0) {
    return response.reason_codes.map((c) => sanitizeText(c));
  }
  if (typeof response.reason_code === 'string' && response.reason_code.trim()) {
    return [sanitizeText(response.reason_code)];
  }
  return [];
}

export function extractMatchedRules(response: DecisionResponse): string[] {
  if (!Array.isArray(response.matched_rules)) return [];
  return response.matched_rules.map((rule) => {
    if (typeof rule === 'string') return sanitizeText(rule);
    if (rule && typeof rule === 'object') {
      const rec = rule as Record<string, unknown>;
      const id = rec.id ?? rec.rule_id;
      if (id) return sanitizeText(id);
      return JSON.stringify(rule);
    }
    return sanitizeText(rule);
  });
}

export function extractActions(response: DecisionResponse): string[] {
  if (!Array.isArray(response.actions)) return [];
  return response.actions.map((action) => {
    if (typeof action === 'string') return sanitizeText(action);
    if (action && typeof action === 'object') {
      const rec = action as Record<string, unknown>;
      const type = rec.type ?? rec.action;
      if (type) return sanitizeText(type);
      return JSON.stringify(action);
    }
    return sanitizeText(action);
  });
}

export function extractBalanceAfter(response: DecisionResponse): number | null {
  if (typeof response.balance_after === 'number' && Number.isFinite(response.balance_after)) {
    return response.balance_after;
  }
  if (typeof response.available_balance === 'number' && Number.isFinite(response.available_balance)) {
    return response.available_balance;
  }
  return null;
}

export function formatSeqId(seq: number | string | undefined): string {
  if (seq === undefined || seq === null) return '—';
  const num = Number(seq);
  if (!Number.isFinite(num)) return sanitizeText(seq);
  return `SEQ-${String(num).padStart(6, '0')}`;
}
