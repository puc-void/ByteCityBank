"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processEventInOrder = processEventInOrder;
const timeUtils_1 = require("../utils/timeUtils");
const featureEngine_1 = require("./featureEngine");
const keywordCatalog_1 = require("./keywordCatalog");
const ruleCompiler_1 = require("./ruleCompiler");
const ruleEvaluator_1 = require("./ruleEvaluator");
const PLAIN_ACK = {
    decision: 'ACK',
    reason_codes: ['NONE'],
    matched_rules: [],
    actions: [],
};
function formatExplanation(decision, matchedRules, reasonCodes, facts) {
    const rulePart = matchedRules.length > 0 ? matchedRules.join(', ') : 'default';
    const reasonPart = reasonCodes.join(', ');
    const factEntries = Object.entries(facts)
        .map(([k, v]) => `${k}=${v === null ? 'null' : String(v)}`)
        .join(', ');
    return factEntries
        ? `${decision} by ${rulePart} (${reasonPart}); facts: ${factEntries}.`
        : `${decision} by ${rulePart} (${reasonPart}).`;
}
async function processEventInOrder(runtime, event) {
    const tsMs = (0, timeUtils_1.parseTimestampMs)(event.ts);
    // Handle RULES_UPDATE
    if (event.type === 'RULES_UPDATE') {
        const compiled = await (0, ruleCompiler_1.compileRuleset)(event.rules);
        if (!compiled) {
            // Rule Language §1.8: previous ruleset stays in force, 422 takes seq's turn
            return { status: 422, body: { error: 'COMPILATION_FAILED' } };
        }
        runtime.ruleset = compiled;
        recordHistory(runtime, event, tsMs);
        return { status: 200, body: PLAIN_ACK };
    }
    // Handle ANALYST_VERDICT
    if (event.type === 'ANALYST_VERDICT') {
        const refSeq = event.ref_seq;
        const verdict = event.verdict;
        const refEvent = runtime.historyBySeq.get(refSeq);
        let transferPayee;
        if (refEvent && refEvent.type === 'TRANSFER') {
            const cp = refEvent.counterparty;
            if (typeof cp?.account_id === 'string') {
                transferPayee = cp.account_id;
            }
        }
        runtime.ledger.applyAnalystVerdict(refSeq, verdict, transferPayee);
        recordHistory(runtime, event, tsMs);
        return { status: 200, body: PLAIN_ACK };
    }
    // Non-money events
    if (!(0, keywordCatalog_1.isMoneyEvent)(event.type)) {
        recordHistory(runtime, event, tsMs);
        return { status: 200, body: PLAIN_ACK };
    }
    // Money events (§10.2 Decision Pipeline)
    const accountId = event.account_id;
    const amount = event.amount;
    // Step 1: Money coming in (SALARY_CREDIT, REMITTANCE_IN)
    if ((0, keywordCatalog_1.isMoneyIn)(event.type)) {
        const balanceAfter = runtime.ledger.credit(accountId, amount);
        recordHistory(runtime, event, tsMs);
        return {
            status: 200,
            body: {
                decision: 'APPROVE',
                reason_codes: ['NONE'],
                matched_rules: [],
                actions: [],
                balance_after: balanceAfter,
                explanation: `APPROVE incoming ${event.type} of ${amount} Taka.`,
            },
        };
    }
    // Money-out event
    const acc = runtime.ledger.getAccount(accountId);
    // Step 2: Frozen account
    if (acc.frozen) {
        recordHistory(runtime, event, tsMs);
        return {
            status: 200,
            body: {
                decision: 'DECLINE',
                reason_codes: ['ACCOUNT_FROZEN'],
                matched_rules: [],
                actions: [],
                balance_after: acc.balance,
                explanation: 'DECLINE because source account is frozen (ACCOUNT_FROZEN).',
            },
        };
    }
    // Step 3: Insufficient funds
    if (acc.balance < amount) {
        recordHistory(runtime, event, tsMs);
        return {
            status: 200,
            body: {
                decision: 'DECLINE',
                reason_codes: ['INSUFFICIENT_FUNDS'],
                matched_rules: [],
                actions: [],
                balance_after: acc.balance,
                explanation: `DECLINE due to insufficient funds: available=${acc.balance}, amount=${amount}.`,
            },
        };
    }
    // Step 4: Rule engine
    const referencedFacts = (0, ruleEvaluator_1.collectReferencedFactKeywords)(runtime.ruleset);
    const facts = (0, featureEngine_1.computeFacts)(referencedFacts, event, {
        availableBalance: acc.balance,
        confirmedFraudPayees: runtime.ledger.confirmedFraudPayees,
        history: runtime.history,
    });
    const evalRes = (0, ruleEvaluator_1.evaluateRuleset)(runtime.ruleset, event, facts);
    let finalDecision = evalRes.decision;
    let finalReasons = evalRes.reason_codes;
    const matchedRules = evalRes.matched_rules;
    // Step 5: Hold capacity
    if (finalDecision === 'HOLD' && !runtime.ledger.canAcceptHold(tsMs)) {
        finalDecision = 'APPROVE';
        finalReasons = ['HOLD_CAPACITY_EXCEEDED'];
    }
    // Step 6: Freeze
    const actions = [];
    if (finalDecision === 'DECLINE' && evalRes.freeze) {
        actions.push({ type: 'FREEZE', account_id: accountId });
        runtime.ledger.freezeAccount(accountId);
    }
    // Step 7: Apply money effect & store
    let balanceAfter = acc.balance;
    const isInternalTransfer = event.type === 'TRANSFER' && event.rail === 'INTERNAL';
    const cp = event.counterparty;
    const cpAccountId = typeof cp?.account_id === 'string' ? cp.account_id : undefined;
    if (finalDecision === 'APPROVE') {
        balanceAfter = runtime.ledger.debit(accountId, amount);
        if (isInternalTransfer && cpAccountId) {
            runtime.ledger.credit(cpAccountId, amount);
        }
    }
    else if (finalDecision === 'HOLD') {
        const cust = event.customer;
        balanceAfter = runtime.ledger.reserveHold(event.seq, accountId, cust.id, amount, tsMs, isInternalTransfer, cpAccountId);
    }
    recordHistory(runtime, event, tsMs);
    return {
        status: 200,
        body: {
            decision: finalDecision,
            reason_codes: finalReasons,
            matched_rules: matchedRules,
            actions,
            balance_after: balanceAfter,
            facts,
            explanation: formatExplanation(finalDecision, matchedRules, finalReasons, facts),
        },
    };
}
function recordHistory(runtime, event, tsMs) {
    runtime.history.push({ seq: event.seq, tsMs, event });
    runtime.historyBySeq.set(event.seq, event);
}
