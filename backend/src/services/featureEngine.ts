import { BaseEvent, EventType, HistoryEntry } from '../types';
import {
  getDhakaCalendarDaysDiff,
  getDhakaHour,
  parseTimestampMs,
  wholeMinutesDiff,
} from '../utils/timeUtils';
import { isMoneyOut } from './keywordCatalog';

export interface FeatureContext {
  availableBalance: number;
  confirmedFraudPayees: Set<string>;
  history: HistoryEntry[];
}

function getCustomerId(e: BaseEvent): string | undefined {
  const c = e.customer as Record<string, unknown> | undefined;
  return typeof c?.id === 'string' ? c.id : undefined;
}

function getAccountId(e: BaseEvent): string | undefined {
  return typeof e.account_id === 'string' ? e.account_id : undefined;
}

function getCardId(e: BaseEvent): string | undefined {
  return typeof e.card_id === 'string' ? e.card_id : undefined;
}

function getDeviceId(e: BaseEvent): string | undefined {
  return typeof e.device_id === 'string' ? e.device_id : undefined;
}

function getCounterpartyAccountId(e: BaseEvent): string | undefined {
  const cp = e.counterparty as Record<string, unknown> | undefined;
  return typeof cp?.account_id === 'string' ? cp.account_id : undefined;
}

function inWindow(entryTsMs: number, currentTsMs: number, minutes: number): boolean {
  return entryTsMs >= currentTsMs - minutes * 60000 && entryTsMs <= currentTsMs;
}

function distinctValuesCount(
  entries: BaseEvent[],
  extractor: (e: BaseEvent) => unknown,
): number {
  const seen = new Set<string>();
  for (const e of entries) {
    const val = extractor(e);
    if (val !== undefined && val !== null) {
      seen.add(`${typeof val}:${String(val)}`);
    }
  }
  return seen.size;
}

function computeSingleFact(
  keyword: string,
  event: BaseEvent,
  tsMs: number,
  ctx: FeatureContext,
): string | number | boolean | null {
  const type = event.type as EventType;
  const cust = event.customer as Record<string, unknown> | undefined;

  // Built-in facts
  switch (keyword) {
    case 'account.balance':
      return isMoneyOut(type) ? ctx.availableBalance : null;

    case 'txn.hour':
      return isMoneyOut(type) ? getDhakaHour(tsMs) : null;

    case 'txn.geo_is_home':
      if (!isMoneyOut(type) || typeof event.geo !== 'string' || typeof cust?.home_geo !== 'string') {
        return null;
      }
      return event.geo === cust.home_geo;

    case 'txn.amount_pct_of_monthly_avg': {
      if (!isMoneyOut(type) || typeof event.amount !== 'number' || typeof cust?.avg_monthly_out !== 'number') {
        return null;
      }
      return Math.floor((event.amount * 100) / Math.max(1, cust.avg_monthly_out));
    }

    case 'counterparty.is_new': {
      if (type !== 'TRANSFER') return null;
      const cp = event.counterparty as Record<string, unknown>;
      return cp.first_seen === null;
    }

    case 'counterparty.first_seen_days': {
      if (type !== 'TRANSFER') return null;
      const cp = event.counterparty as Record<string, unknown>;
      if (typeof cp.first_seen !== 'string') return null;
      return getDhakaCalendarDaysDiff(cp.first_seen, tsMs);
    }

    case 'counterparty.confirmed_fraud': {
      if (type !== 'TRANSFER') return null;
      const cpId = getCounterpartyAccountId(event);
      return cpId ? ctx.confirmedFraudPayees.has(cpId) : false;
    }

    case 'counterparty.mins_since_beneficiary_add': {
      if (type !== 'TRANSFER') return null;
      const custId = getCustomerId(event);
      const cpId = getCounterpartyAccountId(event);
      if (!custId || !cpId) return null;
      for (let i = ctx.history.length - 1; i >= 0; i--) {
        const h = ctx.history[i];
        if (
          h.event.type === 'BENEFICIARY_ADD' &&
          getCustomerId(h.event) === custId &&
          (h.event.beneficiary as Record<string, unknown>)?.account_id === cpId
        ) {
          return wholeMinutesDiff(h.tsMs, tsMs);
        }
      }
      return null;
    }
  }

  // History-based features (f.*)
  const curCust = getCustomerId(event);
  const curAcc = getAccountId(event);
  const curCard = getCardId(event);
  const curDev = getDeviceId(event);
  const curCp = getCounterpartyAccountId(event);

  const filterHistory = (
    types: Set<EventType>,
    keyType: 'account' | 'customer' | 'card' | 'device' | 'cp',
    windowMins: number | null,
    includeCurrent: boolean,
    extraPredicate?: (e: BaseEvent) => boolean,
  ): BaseEvent[] | null => {
    const curKey =
      keyType === 'account'
        ? curAcc
        : keyType === 'customer'
          ? curCust
          : keyType === 'card'
            ? curCard
            : keyType === 'device'
              ? curDev
              : curCp;

    if (curKey === undefined) return null;

    const matches: BaseEvent[] = [];
    for (const h of ctx.history) {
      if (!types.has(h.event.type)) continue;
      if (windowMins !== null && !inWindow(h.tsMs, tsMs, windowMins)) continue;
      const hKey =
        keyType === 'account'
          ? getAccountId(h.event)
          : keyType === 'customer'
            ? getCustomerId(h.event)
            : keyType === 'card'
              ? getCardId(h.event)
              : keyType === 'device'
                ? getDeviceId(h.event)
                : getCounterpartyAccountId(h.event);
      if (hKey !== curKey) continue;
      if (extraPredicate && !extraPredicate(h.event)) continue;
      matches.push(h.event);
    }

    if (
      includeCurrent &&
      types.has(type) &&
      (!extraPredicate || extraPredicate(event))
    ) {
      matches.push(event);
    }

    return matches;
  };

  const latestMatch = (
    types: Set<EventType>,
    keyType: 'account' | 'customer',
    extraPredicate?: (e: BaseEvent) => boolean,
  ): HistoryEntry | null | 'MISSING_KEY' => {
    const curKey = keyType === 'account' ? curAcc : curCust;
    if (curKey === undefined) return 'MISSING_KEY';

    for (let i = ctx.history.length - 1; i >= 0; i--) {
      const h = ctx.history[i];
      if (!types.has(h.event.type)) continue;
      const hKey = keyType === 'account' ? getAccountId(h.event) : getCustomerId(h.event);
      if (hKey !== curKey) continue;
      if (extraPredicate && !extraPredicate(h.event)) continue;
      return h;
    }
    return null;
  };

  const OUT_TYPES = new Set<EventType>(['TRANSFER', 'MFS_CASHOUT', 'CARD_TXN', 'BILL_PAY']);

  switch (keyword) {
    case 'f.agents_90m': {
      const list = filterHistory(new Set(['MFS_CASHOUT']), 'account', 90, true);
      return list === null ? null : distinctValuesCount(list, (e) => e.agent_id);
    }
    case 'f.bills_20m': {
      const list = filterHistory(new Set(['BILL_PAY']), 'account', 20, false);
      return list === null ? null : list.length;
    }
    case 'f.card_30m': {
      const list = filterHistory(new Set(['CARD_TXN']), 'card', 30, false);
      return list === null ? null : list.length;
    }
    case 'f.card_cnt_5m': {
      const list = filterHistory(new Set(['CARD_TXN']), 'card', 5, false);
      return list === null ? null : list.length;
    }
    case 'f.card_count_10m': {
      const list = filterHistory(new Set(['CARD_TXN']), 'card', 10, false);
      return list === null ? null : list.length;
    }
    case 'f.card_txn_15m': {
      const list = filterHistory(new Set(['CARD_TXN']), 'card', 15, false);
      return list === null ? null : list.length;
    }
    case 'f.card_max_120m': {
      const list = filterHistory(new Set(['CARD_TXN']), 'card', 120, true);
      if (!list || list.length === 0) return null;
      return Math.max(...list.map((e) => Number(e.amount)));
    }
    case 'f.card_max_30m': {
      const list = filterHistory(new Set(['CARD_TXN']), 'card', 30, false);
      if (!list || list.length === 0) return null;
      return Math.max(...list.map((e) => Number(e.amount)));
    }
    case 'f.small_card_10m': {
      const list = filterHistory(
        new Set(['CARD_TXN']),
        'card',
        10,
        false,
        (e) => typeof e.amount === 'number' && e.amount <= 100,
      );
      return list === null ? null : list.length;
    }
    case 'f.cash_count_60m': {
      const list = filterHistory(new Set(['MFS_CASHOUT']), 'customer', 60, false);
      return list === null ? null : list.length;
    }
    case 'f.cash_max_45m': {
      const list = filterHistory(new Set(['MFS_CASHOUT']), 'account', 45, false);
      if (!list || list.length === 0) return null;
      return Math.max(...list.map((e) => Number(e.amount)));
    }
    case 'f.cashouts_10m': {
      const list = filterHistory(new Set(['MFS_CASHOUT']), 'account', 10, false);
      return list === null ? null : list.length;
    }
    case 'f.cp_senders_30m': {
      const list = filterHistory(new Set(['TRANSFER']), 'cp', 30, true);
      return list === null ? null : distinctValuesCount(list, (e) => e.account_id);
    }
    case 'f.payers_60m': {
      const list = filterHistory(new Set(['TRANSFER']), 'cp', 60, false);
      return list === null ? null : distinctValuesCount(list, (e) => e.account_id);
    }
    case 'f.senders_15m': {
      const list = filterHistory(new Set(['TRANSFER']), 'cp', 15, true);
      return list === null ? null : distinctValuesCount(list, (e) => e.account_id);
    }
    case 'f.senders_to_cp_60m': {
      const list = filterHistory(new Set(['TRANSFER']), 'cp', 60, true);
      return list === null ? null : distinctValuesCount(list, (e) => e.account_id);
    }
    case 'f.cust_amt_60m': {
      const list = filterHistory(new Set(['TRANSFER', 'LOGIN']), 'customer', 60, false);
      if (list === null) return null;
      return list.reduce((sum, e) => sum + (typeof e.amount === 'number' ? e.amount : 0), 0);
    }
    case 'f.dev_big_60m': {
      const list = filterHistory(
        new Set(['TRANSFER', 'MFS_CASHOUT']),
        'device',
        60,
        false,
        (e) => typeof e.amount === 'number' && e.amount >= 10000,
      );
      return list === null ? null : list.length;
    }
    case 'f.dev_fail_30m': {
      const list = filterHistory(
        new Set(['LOGIN']),
        'device',
        30,
        false,
        (e) => e.success === false,
      );
      return list === null ? null : list.length;
    }
    case 'f.dev_people_60m': {
      const list = filterHistory(new Set(['LOGIN', 'TRANSFER']), 'device', 60, false);
      return list === null ? null : distinctValuesCount(list, (e) => getCustomerId(e));
    }
    case 'f.devices_60m': {
      const list = filterHistory(new Set(['LOGIN']), 'customer', 60, false);
      return list === null ? null : distinctValuesCount(list, (e) => e.device_id);
    }
    case 'f.failed_25m': {
      const list = filterHistory(new Set(['LOGIN']), 'customer', 25, false, (e) => e.success === false);
      return list === null ? null : list.length;
    }
    case 'f.failed_logins_20m':
    case 'f.failed_logins_30m':
    case 'f.failed_logins_45m':
    case 'f.failed_logins_60m': {
      const mins = Number(keyword.slice('f.failed_logins_'.length, -1));
      const list = filterHistory(new Set(['LOGIN']), 'customer', mins, false, (e) => e.success === false);
      return list === null ? null : list.length;
    }
    case 'f.last_memo': {
      const entry = latestMatch(new Set(['TRANSFER']), 'account');
      if (entry === 'MISSING_KEY' || entry === null) return null;
      return typeof entry.event.memo === 'string' ? entry.event.memo : null;
    }
    case 'f.last_out_memo': {
      const entry = latestMatch(new Set(['TRANSFER', 'MFS_CASHOUT']), 'account');
      if (entry === 'MISSING_KEY' || entry === null) return null;
      return typeof entry.event.memo === 'string' ? entry.event.memo : null;
    }
    case 'f.last_reset_method': {
      const entry = latestMatch(new Set(['PASSWORD_RESET']), 'customer');
      if (entry === 'MISSING_KEY' || entry === null) return null;
      return typeof entry.event.method === 'string' ? entry.event.method : null;
    }
    case 'f.new_device': {
      const entry = latestMatch(new Set(['DEVICE_CHANGE']), 'customer');
      if (entry === 'MISSING_KEY' || entry === null) return null;
      return typeof entry.event.new_device_id === 'string' ? entry.event.new_device_id : null;
    }
    case 'f.mins_since_device_change': {
      const entry = latestMatch(new Set(['DEVICE_CHANGE']), 'customer');
      if (entry === 'MISSING_KEY' || entry === null) return null;
      return wholeMinutesDiff(entry.tsMs, tsMs);
    }
    case 'f.mins_since_fail': {
      const entry = latestMatch(new Set(['LOGIN']), 'customer', (e) => e.success === false);
      if (entry === 'MISSING_KEY' || entry === null) return null;
      return wholeMinutesDiff(entry.tsMs, tsMs);
    }
    case 'f.mins_since_login': {
      const entry = latestMatch(new Set(['LOGIN']), 'customer', (e) => e.success === true);
      if (entry === 'MISSING_KEY' || entry === null) return null;
      return wholeMinutesDiff(entry.tsMs, tsMs);
    }
    case 'f.mins_since_out': {
      const entry = latestMatch(OUT_TYPES, 'account');
      if (entry === 'MISSING_KEY' || entry === null) return null;
      return wholeMinutesDiff(entry.tsMs, tsMs);
    }
    case 'f.mins_since_reset': {
      const entry = latestMatch(new Set(['PASSWORD_RESET']), 'customer');
      if (entry === 'MISSING_KEY' || entry === null) return null;
      return wholeMinutesDiff(entry.tsMs, tsMs);
    }
    case 'f.mins_since_sim_swap': {
      const entry = latestMatch(new Set(['SIM_SWAP']), 'customer');
      if (entry === 'MISSING_KEY' || entry === null) return null;
      return wholeMinutesDiff(entry.tsMs, tsMs);
    }
    case 'f.out_cnt_60m': {
      const list = filterHistory(OUT_TYPES, 'account', 60, false);
      return list === null ? null : list.length;
    }
    case 'f.out_count_10m':
    case 'f.out_count_15m':
    case 'f.out_count_20m':
    case 'f.out_count_25m':
    case 'f.out_count_30m': {
      const mins = Number(keyword.slice('f.out_count_'.length, -1));
      const list = filterHistory(OUT_TYPES, 'account', mins, false);
      return list === null ? null : list.length;
    }
    case 'f.out_new_sum_90m': {
      const list = filterHistory(
        new Set(['TRANSFER']),
        'account',
        90,
        false,
        (e) => {
          const cp = e.counterparty as Record<string, unknown> | undefined;
          return cp?.first_seen === null || cp?.first_seen === undefined;
        },
      );
      if (list === null) return null;
      return list.reduce((sum, e) => sum + (typeof e.amount === 'number' ? e.amount : 0), 0);
    }
    case 'f.out_sum_30m_inc': {
      const list = filterHistory(OUT_TYPES, 'account', 30, true);
      if (list === null) return null;
      return list.reduce((sum, e) => sum + (typeof e.amount === 'number' ? e.amount : 0), 0);
    }
    case 'f.out_sum_15m':
    case 'f.out_sum_30m':
    case 'f.out_sum_60m':
    case 'f.out_sum_90m': {
      const mins = Number(keyword.slice('f.out_sum_'.length, -1));
      const list = filterHistory(OUT_TYPES, 'account', mins, false);
      if (list === null) return null;
      return list.reduce((sum, e) => sum + (typeof e.amount === 'number' ? e.amount : 0), 0);
    }
    case 'f.tr_max_60m': {
      const list = filterHistory(new Set(['TRANSFER']), 'account', 60, false);
      if (!list || list.length === 0) return null;
      return Math.max(...list.map((e) => Number(e.amount)));
    }
  }

  return null;
}

export function computeFacts(
  referencedFacts: Set<string>,
  event: BaseEvent,
  ctx: FeatureContext,
): Record<string, string | number | boolean | null> {
  const tsMs = parseTimestampMs(event.ts);
  const result: Record<string, string | number | boolean | null> = {};

  for (const key of referencedFacts) {
    result[key] = computeSingleFact(key, event, tsMs, ctx);
  }

  return result;
}

