"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidTimestamp = isValidTimestamp;
exports.isValidDateString = isValidDateString;
exports.parseTimestampMs = parseTimestampMs;
exports.getDhakaHour = getDhakaHour;
exports.getDhakaHourKey = getDhakaHourKey;
exports.getDhakaCalendarDaysDiff = getDhakaCalendarDaysDiff;
exports.wholeMinutesDiff = wholeMinutesDiff;
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const TIMESTAMP_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
function isValidTimestamp(ts) {
    if (typeof ts !== 'string' || !TIMESTAMP_REGEX.test(ts)) {
        return false;
    }
    const ms = Date.parse(ts);
    return !Number.isNaN(ms);
}
function isValidDateString(d) {
    if (typeof d !== 'string' || !DATE_REGEX.test(d)) {
        return false;
    }
    const [y, m, day] = d.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, day));
    return (dt.getUTCFullYear() === y &&
        dt.getUTCMonth() === m - 1 &&
        dt.getUTCDate() === day);
}
function parseTimestampMs(ts) {
    return Date.parse(ts);
}
/**
 * Returns Dhaka hour (0-23) for a given epoch ms.
 */
function getDhakaHour(ms) {
    const dhakaDate = new Date(ms + DHAKA_OFFSET_MS);
    return dhakaDate.getUTCHours();
}
/**
 * Returns a unique key for the Dhaka calendar hour (e.g. "2026-12-10T23")
 * so hold_capacity_per_hour is tracked per hour by the Dhaka clock.
 */
function getDhakaHourKey(ms) {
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
function getDhakaCalendarDaysDiff(firstSeenDate, eventTsMs) {
    const [fy, fm, fd] = firstSeenDate.split('-').map(Number);
    const firstMidnightMs = Date.UTC(fy, fm - 1, fd);
    const dhakaEvent = new Date(eventTsMs + DHAKA_OFFSET_MS);
    const eventMidnightMs = Date.UTC(dhakaEvent.getUTCFullYear(), dhakaEvent.getUTCMonth(), dhakaEvent.getUTCDate());
    return Math.floor((eventMidnightMs - firstMidnightMs) / (24 * 60 * 60 * 1000));
}
/**
 * Whole minutes rounded down from earlierMs to currentMs.
 */
function wholeMinutesDiff(earlierMs, currentMs) {
    return Math.floor((currentMs - earlierMs) / 60000);
}
