const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const TIMESTAMP_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidTimestamp(ts: unknown): ts is string {
  if (typeof ts !== 'string' || !TIMESTAMP_REGEX.test(ts)) {
    return false;
  }
  const ms = Date.parse(ts);
  return !Number.isNaN(ms);
}

export function isValidDateString(d: unknown): d is string {
  if (typeof d !== 'string' || !DATE_REGEX.test(d)) {
    return false;
  }
  const [y, m, day] = d.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === day
  );
}

export function parseTimestampMs(ts: string): number {
  return Date.parse(ts);
}

/**
 * Returns Dhaka hour (0-23) for a given epoch ms.
 */
export function getDhakaHour(ms: number): number {
  const dhakaDate = new Date(ms + DHAKA_OFFSET_MS);
  return dhakaDate.getUTCHours();
}

/**
 * Returns a unique key for the Dhaka calendar hour (e.g. "2026-12-10T23")
 * so hold_capacity_per_hour is tracked per hour by the Dhaka clock.
 */
export function getDhakaHourKey(ms: number): string {
  const dhakaDate = new Date(ms + DHAKA_OFFSET_MS);
  const y = dhakaDate.getUTCFullYear();
  const m = String(dhakaDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dhakaDate.getUTCDate()).padStart(2, '0');
  const h = String(dhakaDate.getUTCHours()).padStart(2, '0');
  return `${y}-${m}-${d}T${h}`;
}

/**
 * Returns whole calendar days between a YYYY-MM-DD date (in Dhaka) and event tsMs (in Dhaka).
 */
export function getDhakaCalendarDaysDiff(firstSeenDate: string, eventTsMs: number): number {
  const [fy, fm, fd] = firstSeenDate.split('-').map(Number);
  const firstMidnightMs = Date.UTC(fy, fm - 1, fd);

  const dhakaEvent = new Date(eventTsMs + DHAKA_OFFSET_MS);
  const eventMidnightMs = Date.UTC(
    dhakaEvent.getUTCFullYear(),
    dhakaEvent.getUTCMonth(),
    dhakaEvent.getUTCDate(),
  );

  return Math.floor((eventMidnightMs - firstMidnightMs) / (24 * 60 * 60 * 1000));
}

/**
 * Whole minutes rounded down from earlierMs to currentMs.
 */
export function wholeMinutesDiff(earlierMs: number, currentMs: number): number {
  return Math.floor((currentMs - earlierMs) / 60000);
}

