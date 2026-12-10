import type { DecisionType, NightWatchEvent } from '@/types/events';

export interface DecisionResponse {
  decision: DecisionType;
  reason_codes?: string[];
  reason_code?: string;
  matched_rules?: Array<string | Record<string, unknown>>;
  actions?: Array<string | Record<string, unknown>>;
  balance_after?: number;
  available_balance?: number;
  account_status?: string;
  freeze_status?: string;
  facts?: Record<string, unknown>;
  explanation?: string;
  status?: string;
  processing_status?: string;
  trace_id?: string;
  engine_version?: string;
  session_id?: string;
  seq?: number;
  [key: string]: unknown;
}

export type EventDataSource = 'BACKEND_LIVE' | 'DEMO_SAMPLE';

export interface AnalystResolutionRecord {
  verdict: 'FRAUD' | 'LEGIT';
  analystSeq: number;
  submittedAt: string;
  notes?: string;
  response: DecisionResponse;
}

export interface ObservedEventRecord {
  id: string;
  source: EventDataSource;
  request: NightWatchEvent;
  response: DecisionResponse;
  submittedAt: string;
  latencyMs: number;
  httpStatus: number;
  resolvedByAnalyst?: AnalystResolutionRecord;
}
