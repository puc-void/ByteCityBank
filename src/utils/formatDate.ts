import { sanitizeText } from '@/utils/formatCurrency';

export function formatDateTimeUtc(ts: unknown): string {
  if (typeof ts !== 'string' || !ts.trim()) return '—';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return sanitizeText(ts);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}:${ss} UTC`;
}

export function formatShortTimeUtc(ts: unknown): string {
  if (typeof ts !== 'string' || !ts.trim()) return '—';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return sanitizeText(ts);
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss} UTC`;
}

export function formatRelativeSeconds(ts: unknown): string {
  if (typeof ts !== 'string' || !ts.trim()) return '—';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSec = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  return `${diffHr}h ago`;
}
