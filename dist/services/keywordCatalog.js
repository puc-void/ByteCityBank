"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FEATURE_KEYWORDS = exports.BUILTIN_FACTS = exports.EVENT_FIELDS = exports.MONEY_OUT_TYPES = exports.MONEY_IN_TYPES = exports.EVENT_TYPES = void 0;
exports.isMoneyIn = isMoneyIn;
exports.isMoneyOut = isMoneyOut;
exports.isMoneyEvent = isMoneyEvent;
exports.isKnownFactKeyword = isKnownFactKeyword;
exports.isBuiltInOrFeature = isBuiltInOrFeature;
exports.EVENT_TYPES = new Set([
    'ANALYST_VERDICT',
    'BENEFICIARY_ADD',
    'BILL_PAY',
    'CARD_TXN',
    'DEVICE_CHANGE',
    'LOGIN',
    'MFS_CASHOUT',
    'PASSWORD_RESET',
    'REMITTANCE_IN',
    'RULES_UPDATE',
    'SALARY_CREDIT',
    'SESSION_END',
    'SESSION_START',
    'SIM_SWAP',
    'TRANSFER',
]);
exports.MONEY_IN_TYPES = new Set(['SALARY_CREDIT', 'REMITTANCE_IN']);
exports.MONEY_OUT_TYPES = new Set([
    'TRANSFER',
    'MFS_CASHOUT',
    'CARD_TXN',
    'BILL_PAY',
]);
function isMoneyIn(type) {
    return exports.MONEY_IN_TYPES.has(type);
}
function isMoneyOut(type) {
    return exports.MONEY_OUT_TYPES.has(type);
}
function isMoneyEvent(type) {
    return isMoneyIn(type) || isMoneyOut(type);
}
exports.EVENT_FIELDS = new Set([
    'event.type',
    'event.amount',
    'event.account_id',
    'event.customer.id',
    'event.customer.segment',
    'event.customer.age_band',
    'event.customer.account_age_days',
    'event.customer.last_active_days',
    'event.customer.avg_monthly_out',
    'event.customer.home_geo',
    'event.geo',
    'event.device_id',
    'event.rail',
    'event.memo',
    'event.counterparty.account_id',
    'event.counterparty.bank',
    'event.counterparty.name',
    'event.counterparty.first_seen',
    'event.agent_id',
    'event.card_id',
    'event.merchant.id',
    'event.merchant.category',
    'event.merchant.country',
    'event.entry_mode',
    'event.biller_category',
    'event.source',
    'event.source_country',
    'event.success',
    'event.old_device_id',
    'event.new_device_id',
    'event.method',
    'event.beneficiary.account_id',
    'event.beneficiary.bank',
    'event.beneficiary.name',
    'event.ref_seq',
    'event.verdict',
]);
exports.BUILTIN_FACTS = new Set([
    'account.balance',
    'txn.hour',
    'txn.geo_is_home',
    'txn.amount_pct_of_monthly_avg',
    'counterparty.is_new',
    'counterparty.first_seen_days',
    'counterparty.confirmed_fraud',
    'counterparty.mins_since_beneficiary_add',
]);
exports.FEATURE_KEYWORDS = new Set([
    'f.agents_90m',
    'f.bills_20m',
    'f.card_30m',
    'f.card_cnt_5m',
    'f.card_count_10m',
    'f.card_max_120m',
    'f.card_max_30m',
    'f.card_txn_15m',
    'f.cash_count_60m',
    'f.cash_max_45m',
    'f.cashouts_10m',
    'f.cp_senders_30m',
    'f.cust_amt_60m',
    'f.dev_big_60m',
    'f.dev_fail_30m',
    'f.dev_people_60m',
    'f.devices_60m',
    'f.failed_25m',
    'f.failed_logins_20m',
    'f.failed_logins_30m',
    'f.failed_logins_45m',
    'f.failed_logins_60m',
    'f.last_memo',
    'f.last_out_memo',
    'f.last_reset_method',
    'f.mins_since_device_change',
    'f.mins_since_fail',
    'f.mins_since_login',
    'f.mins_since_out',
    'f.mins_since_reset',
    'f.mins_since_sim_swap',
    'f.new_device',
    'f.out_cnt_60m',
    'f.out_count_10m',
    'f.out_count_15m',
    'f.out_count_20m',
    'f.out_count_25m',
    'f.out_count_30m',
    'f.out_new_sum_90m',
    'f.out_sum_30m_inc',
    'f.out_sum_15m',
    'f.out_sum_30m',
    'f.out_sum_60m',
    'f.out_sum_90m',
    'f.payers_60m',
    'f.senders_15m',
    'f.senders_to_cp_60m',
    'f.small_card_10m',
    'f.tr_max_60m',
]);
function isKnownFactKeyword(keyword) {
    return (exports.EVENT_FIELDS.has(keyword) ||
        exports.BUILTIN_FACTS.has(keyword) ||
        exports.FEATURE_KEYWORDS.has(keyword));
}
function isBuiltInOrFeature(keyword) {
    return exports.BUILTIN_FACTS.has(keyword) || exports.FEATURE_KEYWORDS.has(keyword);
}
