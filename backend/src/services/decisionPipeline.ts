import {
  BaseEvent,
  CompiledRuleset,
  DecisionResponse,
  FreezeAction,
  HistoryEntry,
  HttpResult,
  RawRuleset,
} from '../types';
import { parseTimestampMs } from '../utils/timeUtils';
import { BankLedger } from './bankLedger';
import { computeFacts } from './featureEngine';
import { isMoneyEvent, isMoneyIn } from './keywordCatalog';
import { compileRuleset } from './ruleCompiler';
import { collectReferencedFactKeywords, evaluateRuleset } from './ruleEvaluator';

export interface SessionRuntime {
  sessionId: string;
  gapTimeoutMs: number;
  ledger: BankLedger;
  ruleset: CompiledRuleset;
  history: HistoryEntry[];
  historyBySeq: Map<number, BaseEvent>;
}

const PLAIN_ACK: DecisionResponse = {
  decision: 'ACK',
  reason_codes: ['NONE'],
  matched_rules: [],
  actions: [],
};

function formatExplanation(
  decision: string,
  matchedRules: string[],
  reasonCodes: string[],
  facts: Record<string, string | number | boolean | null>,
): string {
  const rulePart = matchedRules.length > 0 ? matchedRules.join(', ') : 'default';
  const reasonPart = reasonCodes.join(', ');
  const factEntries = Object.entries(facts)
    .map(([k, v]) => `${k}=${v === null ? 'null' : String(v)}`)
    .join(', ');
  return factEntries
    ? `${decision} by ${rulePart} (${reasonPart}); facts: ${factEntries}.`
    : `${decision} by ${rulePart} (${reasonPart}).`;
}

export async function processEventInOrder(
  runtime: SessionRuntime,
  event: BaseEvent,
): Promise<HttpResult> {
  const tsMs = parseTimestampMs(event.ts);

  // Handle RULES_UPDATE
  if (event.type === 'RULES_UPDATE') {
    const compiled = await compileRuleset(event.rules as RawRuleset);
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
    const refSeq = event.ref_seq as number;
    const verdict = event.verdict as 'FRAUD' | 'LEGIT';
    const refEvent = runtime.historyBySeq.get(refSeq);
    let transferPayee: string | undefined;
    if (refEvent && refEvent.type === 'TRANSFER') {
      const cp = refEvent.counterparty as Record<string, unknown> | undefined;
      if (typeof cp?.account_id === 'string') {
        transferPayee = cp.account_id;
      }
    }
    runtime.ledger.applyAnalystVerdict(refSeq, verdict, transferPayee);
    recordHistory(runtime, event, tsMs);
    return { status: 200, body: PLAIN_ACK };
  }

  // Non-money events
  if (!isMoneyEvent(event.type)) {
    recordHistory(runtime, event, tsMs);
    return { status: 200, body: PLAIN_ACK };
  }

  // Money events (§10.2 Decision Pipeline)
  const accountId = event.account_id as string;
  const amount = event.amount as number;

  // Step 1: Money coming in (SALARY_CREDIT, REMITTANCE_IN)
  if (isMoneyIn(event.type)) {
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
  const acc = runtime.ledger.getAccount(accountId)!;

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
  const referencedFacts = collectReferencedFactKeywords(runtime.ruleset);
  const facts = computeFacts(referencedFacts, event, {
    availableBalance: acc.balance,
    confirmedFraudPayees: runtime.ledger.confirmedFraudPayees,
    history: runtime.history,
  });

  const evalRes = evaluateRuleset(runtime.ruleset, event, facts);
  let finalDecision = evalRes.decision;
  let finalReasons = evalRes.reason_codes;
  const matchedRules = evalRes.matched_rules;

  // Step 5: Hold capacity
  if (finalDecision === 'HOLD' && !runtime.ledger.canAcceptHold(tsMs)) {
    finalDecision = 'APPROVE';
    finalReasons = ['HOLD_CAPACITY_EXCEEDED'];
  }

  // Step 6: Freeze
  const actions: FreezeAction[] = [];
  if (finalDecision === 'DECLINE' && evalRes.freeze) {
    actions.push({ type: 'FREEZE', account_id: accountId });
    runtime.ledger.freezeAccount(accountId);
  }

  // Step 7: Apply money effect & store
  let balanceAfter = acc.balance;
  const isInternalTransfer = event.type === 'TRANSFER' && event.rail === 'INTERNAL';
  const cp = event.counterparty as Record<string, unknown> | undefined;
  const cpAccountId = typeof cp?.account_id === 'string' ? cp.account_id : undefined;

  if (finalDecision === 'APPROVE') {
    balanceAfter = runtime.ledger.debit(accountId, amount);
    if (isInternalTransfer && cpAccountId) {
      runtime.ledger.credit(cpAccountId, amount);
    }
  } else if (finalDecision === 'HOLD') {
    const cust = event.customer as Record<string, unknown>;
    balanceAfter = runtime.ledger.reserveHold(
      event.seq,
      accountId,
      cust.id as string,
      amount,
      tsMs,
      isInternalTransfer,
      cpAccountId,
    );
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

function recordHistory(runtime: SessionRuntime, event: BaseEvent, tsMs: number): void {
  runtime.history.push({ seq: event.seq, tsMs, event });
  runtime.historyBySeq.set(event.seq, event);
}

