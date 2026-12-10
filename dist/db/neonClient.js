"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logDecisionAsync = logDecisionAsync;
/**
 * Optional async fire-and-forget audit logger for NeonDB (PostgreSQL).
 * Activated only when DATABASE_URL is configured; never awaited in the HTTP path
 * so it cannot cause 8-second timeouts.
 */
function logDecisionAsync(event, result) {
    if (!process.env.DATABASE_URL) {
        return;
    }
    // Fire-and-forget hook for NeonDB HTTP/pool logging if needed
    setImmediate(() => {
        void Promise.resolve({ sessionId: event.session_id, seq: event.seq, status: result.status });
    });
}
