export type DecisionType = 'APPROVE' | 'HOLD' | 'DECLINE' | 'ACK';

export const EVENT_TYPES = [
  'SESSION_START',
  'LOGIN',
  'DEVICE_CHANGE',
  'SIM_SWAP',
  'PASSWORD_RESET',
  'BENEFICIARY_ADD',
  'TRANSFER',
  'MFS_CASHOUT',
  'CARD_TXN',
  'BILL_PAY',
  'SALARY_CREDIT',
  'REMITTANCE_IN',
  'ANALYST_VERDICT',
  'RULES_UPDATE',
  'SESSION_END',
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export type AnalystVerdictValue = 'FRAUD' | 'LEGIT';

export interface SessionAccountSeed {
  account_id: string;
  customer_id?: string;
  opening_balance?: number;
  currency?: string;
  status?: string;
}

export interface NightWatchEvent {
  session_id: string;
  seq: number;
  type: EventType | string;
  ts: string;
  received_at?: string;
  transaction_id?: string;
  customer_id?: string;
  account_id?: string;
  amount?: number;
  currency?: string;
  channel?: string;
  device_id?: string;
  ip?: string;
  location?: string;
  country?: string;
  counterparty?: string;
  beneficiary_id?: string;
  beneficiary_account?: string;
  merchant?: string;
  merchant_category?: string;
  mfs_provider?: string;
  mfs_number?: string;
  biller_id?: string;
  biller_name?: string;
  opening_balance?: number;
  accounts?: SessionAccountSeed[];
  ref_seq?: number;
  verdict?: AnalystVerdictValue;
  ruleset?: RulesetDocumentRef;
  description?: string;
  [key: string]: unknown;
}

export interface RulesetDocumentRef {
  version: string;
  default_decision: DecisionType;
  rules: Array<Record<string, unknown>>;
  [key: string]: unknown;
}
