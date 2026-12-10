"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sessionManager = void 0;
const async_mutex_1 = require("async-mutex");
const requestValidator_1 = require("../validators/requestValidator");
const bankLedger_1 = require("./bankLedger");
const decisionPipeline_1 = require("./decisionPipeline");
const ruleCompiler_1 = require("./ruleCompiler");
function canonicalStringify(obj) {
    if (obj === null || typeof obj !== 'object') {
        return JSON.stringify(obj);
    }
    if (Array.isArray(obj)) {
        return '[' + obj.map(canonicalStringify).join(',') + ']';
    }
    const keys = Object.keys(obj).sort();
    return ('{' +
        keys
            .map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`)
            .join(',') +
        '}');
}
class SessionManager {
    sessions = new Map();
    creationLocks = new Map();
    getCreationMutex(sessionId) {
        let m = this.creationLocks.get(sessionId);
        if (!m) {
            m = new async_mutex_1.Mutex();
            this.creationLocks.set(sessionId, m);
        }
        return m;
    }
    async handleEvent(event) {
        const sessionId = event.session_id;
        const rawPayload = canonicalStringify(event);
        if (event.type === 'SESSION_START') {
            const cMutex = this.getCreationMutex(sessionId);
            return cMutex.runExclusive(async () => {
                const existing = this.sessions.get(sessionId);
                if (existing) {
                    return existing.mutex.runExclusive(async () => {
                        return this.checkDuplicate(existing, event.seq, rawPayload);
                    });
                }
                return this.initSession(event, rawPayload);
            });
        }
        const session = this.sessions.get(sessionId);
        if (!session) {
            return { status: 400, body: { error: 'UNKNOWN_SESSION' } };
        }
        // Account validation (400 UNKNOWN_ACCOUNT) before taking seq turn
        const accErr = (0, requestValidator_1.validateSessionAndAccounts)(event, new Set((Array.from(this.getAccountIds(session)))));
        if (accErr) {
            return { status: accErr.status, body: { error: accErr.error } };
        }
        // Acquire per-session lock to check state / buffer / process
        let deferredPromise = null;
        const immediateResult = await session.mutex.runExclusive(async () => {
            // 1. Duplicate check
            const dup = session.processed.get(event.seq);
            if (dup) {
                if (dup.rawPayload === rawPayload) {
                    return dup.result;
                }
                return { status: 409, body: { error: 'PAYLOAD_MISMATCH' } };
            }
            // 2. Stale seq check
            if (session.skippedSeqs.has(event.seq) || event.seq < session.expectedSeq) {
                return { status: 409, body: { error: 'STALE_SEQ' } };
            }
            // 3. Exact expected seq
            if (event.seq === session.expectedSeq) {
                const res = await this.executeAndAdvance(session, event, rawPayload);
                await this.drainBuffer(session);
                this.refreshGapTimer(session);
                return res;
            }
            // 4. Out-of-order: seq > expectedSeq
            const existingBuf = session.oooBuffer.get(event.seq);
            if (existingBuf) {
                if (existingBuf.rawPayload !== rawPayload) {
                    return { status: 409, body: { error: 'PAYLOAD_MISMATCH' } };
                }
                deferredPromise = new Promise((resolve) => {
                    existingBuf.resolvers.push(resolve);
                });
                return null;
            }
            deferredPromise = new Promise((resolve) => {
                session.oooBuffer.set(event.seq, {
                    event,
                    rawPayload,
                    resolvers: [resolve],
                });
            });
            this.refreshGapTimer(session);
            return null;
        });
        if (immediateResult !== null) {
            return immediateResult;
        }
        return deferredPromise;
    }
    getAccountIds(session) {
        // BankLedger holds all config.accounts
        const ids = [];
        // Access via hasAccount check is faster; store known IDs on runtime or check ledger
        for (const entry of session.runtime.history) {
            if (typeof entry.event.account_id === 'string') {
                ids.push(entry.event.account_id);
            }
        }
        return session.runtime.accountIds ?? ids;
    }
    checkDuplicate(session, seq, rawPayload) {
        const dup = session.processed.get(seq);
        if (!dup) {
            return { status: 409, body: { error: 'STALE_SEQ' } };
        }
        if (dup.rawPayload === rawPayload) {
            return dup.result;
        }
        return { status: 409, body: { error: 'PAYLOAD_MISMATCH' } };
    }
    async initSession(event, rawPayload) {
        const config = event.config;
        const ledger = new bankLedger_1.BankLedger(config.accounts, config.hold_capacity_per_hour);
        const compiled = await (0, ruleCompiler_1.compileRuleset)(config.rules);
        const emptyRuleset = {
            version: config.rules.version,
            default: config.rules.default,
            rules: [],
        };
        const runtime = {
            sessionId: event.session_id,
            gapTimeoutMs: config.gap_timeout_ms,
            ledger,
            ruleset: compiled ?? emptyRuleset,
            history: [{ seq: event.seq, tsMs: Date.parse(event.ts), event }],
            historyBySeq: new Map([[event.seq, event]]),
            accountIds: config.accounts.map((a) => a.account_id),
        };
        const result = compiled
            ? {
                status: 200,
                body: {
                    decision: 'ACK',
                    reason_codes: ['NONE'],
                    matched_rules: [],
                    actions: [],
                },
            }
            : {
                status: 422,
                body: { error: 'COMPILATION_FAILED' },
            };
        const session = {
            mutex: new async_mutex_1.Mutex(),
            runtime,
            expectedSeq: event.seq + 1,
            processed: new Map([[event.seq, { rawPayload, result }]]),
            skippedSeqs: new Set(),
            oooBuffer: new Map(),
            gapTimer: null,
        };
        this.sessions.set(event.session_id, session);
        return result;
    }
    async executeAndAdvance(session, event, rawPayload) {
        const result = await (0, decisionPipeline_1.processEventInOrder)(session.runtime, event);
        session.processed.set(event.seq, { rawPayload, result });
        session.expectedSeq = event.seq + 1;
        return result;
    }
    async drainBuffer(session) {
        while (session.oooBuffer.has(session.expectedSeq)) {
            const entry = session.oooBuffer.get(session.expectedSeq);
            session.oooBuffer.delete(session.expectedSeq);
            const res = await this.executeAndAdvance(session, entry.event, entry.rawPayload);
            for (const resolve of entry.resolvers) {
                resolve(res);
            }
        }
    }
    refreshGapTimer(session) {
        if (session.gapTimer) {
            clearTimeout(session.gapTimer);
            session.gapTimer = null;
        }
        if (session.oooBuffer.size === 0) {
            return;
        }
        const timeoutMs = session.runtime.gapTimeoutMs;
        session.gapTimer = setTimeout(() => {
            void session.mutex.runExclusive(async () => {
                session.gapTimer = null;
                if (session.oooBuffer.size === 0)
                    return;
                const minBufferedSeq = Math.min(...session.oooBuffer.keys());
                for (let s = session.expectedSeq; s < minBufferedSeq; s++) {
                    if (!session.processed.has(s)) {
                        session.skippedSeqs.add(s);
                    }
                }
                session.expectedSeq = minBufferedSeq;
                await this.drainBuffer(session);
                this.refreshGapTimer(session);
            });
        }, timeoutMs);
    }
}
exports.sessionManager = new SessionManager();
