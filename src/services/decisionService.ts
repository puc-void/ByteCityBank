import { apiRequest } from '@/services/apiClient';
import type { DecisionResponse } from '@/types/decisions';
import type { NightWatchEvent } from '@/types/events';

export interface SubmitDecisionResult {
  response: DecisionResponse;
  status: number;
  latencyMs: number;
}

/**
 * Submits a banking event to POST /decide without automatic retries
 * (duplicate submissions can mutate backend sequence/session state).
 */
export async function submitDecisionEvent(
  eventPayload: NightWatchEvent,
  baseUrl: string,
  timeoutMs: number,
): Promise<SubmitDecisionResult> {
  const { data, status, latencyMs } = await apiRequest<DecisionResponse>({
    baseUrl,
    timeoutMs,
    method: 'POST',
    path: '/decide',
    body: eventPayload,
  });

  return {
    response: data,
    status,
    latencyMs,
  };
}

/**
 * Explicit synthetic demo evaluator used ONLY when the user clicks
 * "Simulate in Demo Mode (Synthetic)" while the backend is offline.
 * Strictly tagged DEMO_SAMPLE and never presented as real backend output.
 */
export function simulateDemoDecision(eventPayload: NightWatchEvent): SubmitDecisionResult {
  const started = performance.now();
  const amount = typeof eventPayload.amount === 'number' ? eventPayload.amount : 0;

  let decision: DecisionResponse['decision'] = 'APPROVE';
  let reasonCodes = ['DEMO_PROFILE_NORMAL'];
  let matchedRules: string[] = [];
  let actions: string[] = ['DEMO_LOG_ONLY'];
  let explanation =
    'Simulated Demo Mode response (backend offline): event passed baseline synthetic checks.';

  if (
    eventPayload.type === 'SESSION_START' ||
    eventPayload.type === 'SESSION_END' ||
    eventPayload.type === 'RULES_UPDATE' ||
    eventPayload.type === 'ANALYST_VERDICT' ||
    eventPayload.type === 'SALARY_CREDIT' ||
    eventPayload.type === 'REMITTANCE_IN' ||
    eventPayload.type === 'BENEFICIARY_ADD' ||
    eventPayload.type === 'SIM_SWAP'
  ) {
    decision = 'ACK';
    reasonCodes = [`DEMO_${eventPayload.type}_ACK`];
    matchedRules = [];
    actions = ['DEMO_STATE_UPDATED'];
    explanation = `Simulated Demo Mode response: lifecycle event ${eventPayload.type} acknowledged.`;
  } else if (amount >= 400000) {
    decision = 'DECLINE';
    reasonCodes = ['DEMO_HIGH_AMOUNT_DECLINE'];
    matchedRules = ['RULE_01_IMPOSSIBLE_TRAVEL_DEVICE'];
    actions = ['DECLINE_TXN', 'LOCK_ACCOUNT_IMMEDIATE'];
    explanation = `Simulated Demo Mode response: amount ${amount.toLocaleString()} exceeded synthetic high-value limit.`;
  } else if (
    amount >= 50000 ||
    eventPayload.type === 'DEVICE_CHANGE' ||
    eventPayload.type === 'PASSWORD_RESET'
  ) {
    decision = 'HOLD';
    reasonCodes = ['SIM_SWAP_RECENT', 'NEW_BENEFICIARY_HIGH_AMOUNT'];
    matchedRules = ['RULE_04_SIM_SWAP_TRANSFER'];
    actions = ['HOLD_TRANSACTION'];
    explanation =
      'Simulated Demo Mode response: transaction placed on synthetic HOLD for Analyst Workbench demonstration.';
  }

  return {
    status: 200,
    latencyMs: Math.max(4, Math.round(performance.now() - started)),
    response: {
      decision,
      reason_codes: reasonCodes,
      matched_rules: matchedRules,
      actions,
      status: 'DEMO_SIMULATED',
      trace_id: `demo_${Date.now().toString(36)}`,
      session_id: eventPayload.session_id,
      seq: eventPayload.seq,
      explanation,
    },
  };
}
