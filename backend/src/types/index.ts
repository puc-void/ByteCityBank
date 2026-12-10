export type EventType =
  | 'ANALYST_VERDICT'
  | 'BENEFICIARY_ADD'
  | 'BILL_PAY'
  | 'CARD_TXN'
  | 'DEVICE_CHANGE'
  | 'LOGIN'
  | 'MFS_CASHOUT'
  | 'PASSWORD_RESET'
  | 'REMITTANCE_IN'
  | 'RULES_UPDATE'
  | 'SALARY_CREDIT'
  | 'SESSION_END'
  | 'SESSION_START'
  | 'SIM_SWAP'
  | 'TRANSFER';

export type Decision = 'APPROVE' | 'HOLD' | 'DECLINE' | 'ACK';
export type RuleDecision = 'APPROVE' | 'HOLD' | 'DECLINE';

export type FraudReason =
  | 'ACCOUNT_TAKEOVER'
  | 'MULE_ACTIVITY'
  | 'SOCIAL_ENGINEERING_SCAM'
  | 'CARD_TESTING'
  | 'DORMANT_REACTIVATION'
  | 'NONE';

export type SystemReason =
  | 'ACCOUNT_FROZEN'
  | 'INSUFFICIENT_FUNDS'
  | 'HOLD_CAPACITY_EXCEEDED';

export type ReasonCode = FraudReason | SystemReason;

export type ErrorCode =
  | 'MALFORMED_JSON'
  | 'MISSING_FIELD'
  | 'INVALID_FIELD'
  | 'UNKNOWN_TYPE'
  | 'UNKNOWN_SESSION'
  | 'UNKNOWN_ACCOUNT'
  | 'PAYLOAD_MISMATCH'
  | 'STALE_SEQ'
  | 'COMPILATION_FAILED';

export type Operator =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'
  | 'not_in'
  | 'contains_any'
  | 'is_missing';

export type Condition =
  | { fact: string; op: Operator; value?: unknown }
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition };

export interface RawRule {
  id: string;
  priority: number;
  enabled: boolean;
  text: string;
}

export interface RawRuleset {
  version: string;
  default: {
    decision: RuleDecision;
    reason: FraudReason;
  };
  rules: RawRule[];
}

export interface CompiledRule {
  id: string;
  priority: number;
  enabled: boolean;
  when: Condition;
  then: {
    decision: RuleDecision;
    reason: FraudReason;
    freeze?: boolean;
  };
  stop: boolean;
}

export interface CompiledRuleset {
  version: string;
  default: {
    decision: RuleDecision;
    reason: FraudReason;
  };
  rules: CompiledRule[];
}

export interface CustomerBlock {
  id: string;
  segment: 'STUDENT' | 'SALARIED' | 'BUSINESS' | 'ELDERLY' | 'EXPAT_FAMILY' | 'GENERAL';
  age_band: '18-25' | '26-35' | '36-45' | '46-59' | '60+';
  account_age_days: number;
  last_active_days: number;
  avg_monthly_out: number;
  home_geo: string;
}

export interface CounterpartyBlock {
  account_id: string;
  bank: string;
  name: string;
  first_seen: string | null;
}

export interface BeneficiaryBlock {
  account_id: string;
  bank: string;
  name: string;
}

export interface MerchantBlock {
  id: string;
  category: string;
  country: string;
}

export interface AccountConfig {
  account_id: string;
  customer_id: string;
  balance: number;
}

export interface SessionConfig {
  night_start: string;
  night_end: string;
  hold_capacity_per_hour: number;
  gap_timeout_ms: number;
  accounts: AccountConfig[];
  rules: RawRuleset;
}

export interface BaseEvent {
  session_id: string;
  seq: number;
  type: EventType;
  ts: string;
  received_at: string;
  [key: string]: unknown;
}

export interface FreezeAction {
  type: 'FREEZE';
  account_id: string;
}

export interface DecisionResponse {
  decision: Decision;
  reason_codes: ReasonCode[];
  matched_rules: string[];
  actions: FreezeAction[];
  balance_after?: number | null;
  facts?: Record<string, string | number | boolean | null>;
  explanation?: string;
}

export interface HttpResult {
  status: number;
  body: DecisionResponse | { error: ErrorCode };
}

export interface AccountState {
  account_id: string;
  customer_id: string;
  balance: number;
  frozen: boolean;
}

export interface OpenHold {
  seq: number;
  account_id: string;
  customer_id: string;
  amount: number;
  is_internal_transfer: boolean;
  counterparty_account_id?: string;
  resolved: boolean;
}

export interface HistoryEntry {
  seq: number;
  tsMs: number;
  event: BaseEvent;
}

