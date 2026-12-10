"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateEventStructure = validateEventStructure;
exports.validateSessionAndAccounts = validateSessionAndAccounts;
const keywordCatalog_1 = require("../services/keywordCatalog");
const timeUtils_1 = require("../utils/timeUtils");
const SEGMENTS = new Set(['STUDENT', 'SALARIED', 'BUSINESS', 'ELDERLY', 'EXPAT_FAMILY', 'GENERAL']);
const AGE_BANDS = new Set(['18-25', '26-35', '36-45', '46-59', '60+']);
const RAILS = new Set(['NPSB', 'BEFTN', 'RTGS', 'INTERNAL']);
const ENTRY_MODES = new Set(['ONLINE', 'POS']);
const VERDICTS = new Set(['FRAUD', 'LEGIT']);
function isPlainObject(v) {
    return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function isNonEmptyString(v) {
    return typeof v === 'string' && v.length > 0;
}
function isInt(v) {
    return typeof v === 'number' && Number.isInteger(v);
}
function checkRequiredField(obj, key) {
    if (!(key in obj) || obj[key] === null || obj[key] === undefined) {
        return { status: 400, error: 'MISSING_FIELD' };
    }
    return null;
}
function validateCustomer(raw) {
    if (!isPlainObject(raw)) {
        return { status: 400, error: 'INVALID_FIELD' };
    }
    const req = [
        'id',
        'segment',
        'age_band',
        'account_age_days',
        'last_active_days',
        'avg_monthly_out',
        'home_geo',
    ];
    for (const k of req) {
        const err = checkRequiredField(raw, k);
        if (err)
            return err;
    }
    if (!isNonEmptyString(raw.id) ||
        typeof raw.segment !== 'string' ||
        !SEGMENTS.has(raw.segment) ||
        typeof raw.age_band !== 'string' ||
        !AGE_BANDS.has(raw.age_band) ||
        !isInt(raw.account_age_days) ||
        raw.account_age_days < 0 ||
        !isInt(raw.last_active_days) ||
        raw.last_active_days < 0 ||
        !isInt(raw.avg_monthly_out) ||
        raw.avg_monthly_out < 0 ||
        typeof raw.home_geo !== 'string') {
        return { status: 400, error: 'INVALID_FIELD' };
    }
    return null;
}
function validateCounterparty(raw) {
    if (!isPlainObject(raw)) {
        return { status: 400, error: 'INVALID_FIELD' };
    }
    for (const k of ['account_id', 'bank', 'name']) {
        const err = checkRequiredField(raw, k);
        if (err)
            return err;
        if (typeof raw[k] !== 'string') {
            return { status: 400, error: 'INVALID_FIELD' };
        }
    }
    // counterparty.first_seen key itself is required, value may be null or YYYY-MM-DD
    if (!('first_seen' in raw) || raw.first_seen === undefined) {
        return { status: 400, error: 'MISSING_FIELD' };
    }
    if (raw.first_seen !== null && !(0, timeUtils_1.isValidDateString)(raw.first_seen)) {
        return { status: 400, error: 'INVALID_FIELD' };
    }
    return null;
}
function validateBeneficiary(raw) {
    if (!isPlainObject(raw)) {
        return { status: 400, error: 'INVALID_FIELD' };
    }
    for (const k of ['account_id', 'bank', 'name']) {
        const err = checkRequiredField(raw, k);
        if (err)
            return err;
        if (typeof raw[k] !== 'string') {
            return { status: 400, error: 'INVALID_FIELD' };
        }
    }
    return null;
}
function validateMerchant(raw) {
    if (!isPlainObject(raw)) {
        return { status: 400, error: 'INVALID_FIELD' };
    }
    for (const k of ['id', 'category', 'country']) {
        const err = checkRequiredField(raw, k);
        if (err)
            return err;
        if (typeof raw[k] !== 'string') {
            return { status: 400, error: 'INVALID_FIELD' };
        }
    }
    return null;
}
function validateEventStructure(body) {
    if (!isPlainObject(body)) {
        return { status: 400, error: 'MALFORMED_JSON' };
    }
    // Envelope checks
    for (const k of ['session_id', 'seq', 'type', 'ts', 'received_at']) {
        const err = checkRequiredField(body, k);
        if (err)
            return err;
    }
    if (!isNonEmptyString(body.session_id)) {
        return { status: 400, error: 'INVALID_FIELD' };
    }
    if (!isInt(body.seq) || body.seq < 1) {
        return { status: 400, error: 'INVALID_FIELD' };
    }
    if (typeof body.type !== 'string') {
        return { status: 400, error: 'INVALID_FIELD' };
    }
    if (!keywordCatalog_1.EVENT_TYPES.has(body.type)) {
        return { status: 400, error: 'UNKNOWN_TYPE' };
    }
    if (!(0, timeUtils_1.isValidTimestamp)(body.ts) || !(0, timeUtils_1.isValidTimestamp)(body.received_at)) {
        return { status: 400, error: 'INVALID_FIELD' };
    }
    const type = body.type;
    // Type-specific required fields
    switch (type) {
        case 'SESSION_START': {
            const err = checkRequiredField(body, 'config');
            if (err)
                return err;
            if (!isPlainObject(body.config))
                return { status: 400, error: 'INVALID_FIELD' };
            const cfg = body.config;
            for (const k of ['night_start', 'night_end', 'hold_capacity_per_hour', 'gap_timeout_ms', 'accounts', 'rules']) {
                const ce = checkRequiredField(cfg, k);
                if (ce)
                    return ce;
            }
            if (!(0, timeUtils_1.isValidTimestamp)(cfg.night_start) ||
                !(0, timeUtils_1.isValidTimestamp)(cfg.night_end) ||
                !isInt(cfg.hold_capacity_per_hour) ||
                cfg.hold_capacity_per_hour < 0 ||
                !isInt(cfg.gap_timeout_ms) ||
                cfg.gap_timeout_ms < 0 ||
                !Array.isArray(cfg.accounts) ||
                !isPlainObject(cfg.rules)) {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            for (const acc of cfg.accounts) {
                if (!isPlainObject(acc))
                    return { status: 400, error: 'INVALID_FIELD' };
                if (!isNonEmptyString(acc.account_id) ||
                    !isNonEmptyString(acc.customer_id) ||
                    !isInt(acc.balance) ||
                    acc.balance < 0) {
                    return { status: 400, error: 'INVALID_FIELD' };
                }
            }
            return null;
        }
        case 'SESSION_END':
            return null;
        case 'RULES_UPDATE': {
            const err = checkRequiredField(body, 'rules');
            if (err)
                return err;
            if (!isPlainObject(body.rules))
                return { status: 400, error: 'INVALID_FIELD' };
            return null;
        }
        case 'ANALYST_VERDICT': {
            for (const k of ['ref_seq', 'verdict']) {
                const err = checkRequiredField(body, k);
                if (err)
                    return err;
            }
            if (!isInt(body.ref_seq) || body.ref_seq < 1) {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            if (typeof body.verdict !== 'string' || !VERDICTS.has(body.verdict)) {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            return null;
        }
        case 'SIM_SWAP': {
            const err = checkRequiredField(body, 'customer');
            if (err)
                return err;
            return validateCustomer(body.customer);
        }
        case 'LOGIN': {
            for (const k of ['customer', 'device_id', 'geo', 'success']) {
                const err = checkRequiredField(body, k);
                if (err)
                    return err;
            }
            const ce = validateCustomer(body.customer);
            if (ce)
                return ce;
            if (typeof body.device_id !== 'string' ||
                typeof body.geo !== 'string' ||
                typeof body.success !== 'boolean') {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            return null;
        }
        case 'DEVICE_CHANGE': {
            for (const k of ['customer', 'old_device_id', 'new_device_id']) {
                const err = checkRequiredField(body, k);
                if (err)
                    return err;
            }
            const ce = validateCustomer(body.customer);
            if (ce)
                return ce;
            if (typeof body.old_device_id !== 'string' || typeof body.new_device_id !== 'string') {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            return null;
        }
        case 'PASSWORD_RESET': {
            for (const k of ['customer', 'device_id', 'method']) {
                const err = checkRequiredField(body, k);
                if (err)
                    return err;
            }
            const ce = validateCustomer(body.customer);
            if (ce)
                return ce;
            if (typeof body.device_id !== 'string' || typeof body.method !== 'string') {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            return null;
        }
        case 'BENEFICIARY_ADD': {
            for (const k of ['customer', 'beneficiary']) {
                const err = checkRequiredField(body, k);
                if (err)
                    return err;
            }
            const ce = validateCustomer(body.customer);
            if (ce)
                return ce;
            return validateBeneficiary(body.beneficiary);
        }
        case 'BILL_PAY': {
            for (const k of ['customer', 'account_id', 'amount', 'biller_category']) {
                const err = checkRequiredField(body, k);
                if (err)
                    return err;
            }
            const ce = validateCustomer(body.customer);
            if (ce)
                return ce;
            if (!isNonEmptyString(body.account_id) ||
                !isInt(body.amount) ||
                body.amount <= 0 ||
                typeof body.biller_category !== 'string') {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            return null;
        }
        case 'CARD_TXN': {
            for (const k of ['customer', 'account_id', 'amount', 'card_id', 'merchant', 'entry_mode']) {
                const err = checkRequiredField(body, k);
                if (err)
                    return err;
            }
            const ce = validateCustomer(body.customer);
            if (ce)
                return ce;
            if (!isNonEmptyString(body.account_id) ||
                !isInt(body.amount) ||
                body.amount <= 0 ||
                typeof body.card_id !== 'string' ||
                typeof body.entry_mode !== 'string' ||
                !ENTRY_MODES.has(body.entry_mode)) {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            return validateMerchant(body.merchant);
        }
        case 'MFS_CASHOUT': {
            for (const k of ['customer', 'account_id', 'amount', 'agent_id', 'geo']) {
                const err = checkRequiredField(body, k);
                if (err)
                    return err;
            }
            const ce = validateCustomer(body.customer);
            if (ce)
                return ce;
            if (!isNonEmptyString(body.account_id) ||
                !isInt(body.amount) ||
                body.amount <= 0 ||
                typeof body.agent_id !== 'string' ||
                typeof body.geo !== 'string') {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            if (body.memo !== undefined && body.memo !== null && typeof body.memo !== 'string') {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            return null;
        }
        case 'REMITTANCE_IN': {
            for (const k of ['customer', 'account_id', 'amount', 'source_country']) {
                const err = checkRequiredField(body, k);
                if (err)
                    return err;
            }
            const ce = validateCustomer(body.customer);
            if (ce)
                return ce;
            if (!isNonEmptyString(body.account_id) ||
                !isInt(body.amount) ||
                body.amount <= 0 ||
                typeof body.source_country !== 'string') {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            return null;
        }
        case 'SALARY_CREDIT': {
            for (const k of ['customer', 'account_id', 'amount', 'source']) {
                const err = checkRequiredField(body, k);
                if (err)
                    return err;
            }
            const ce = validateCustomer(body.customer);
            if (ce)
                return ce;
            if (!isNonEmptyString(body.account_id) ||
                !isInt(body.amount) ||
                body.amount <= 0 ||
                typeof body.source !== 'string') {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            return null;
        }
        case 'TRANSFER': {
            for (const k of ['customer', 'account_id', 'amount', 'rail', 'device_id', 'geo', 'counterparty']) {
                const err = checkRequiredField(body, k);
                if (err)
                    return err;
            }
            const ce = validateCustomer(body.customer);
            if (ce)
                return ce;
            if (!isNonEmptyString(body.account_id) ||
                !isInt(body.amount) ||
                body.amount <= 0 ||
                typeof body.rail !== 'string' ||
                !RAILS.has(body.rail) ||
                typeof body.device_id !== 'string' ||
                typeof body.geo !== 'string') {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            if (body.memo !== undefined && body.memo !== null && typeof body.memo !== 'string') {
                return { status: 400, error: 'INVALID_FIELD' };
            }
            return validateCounterparty(body.counterparty);
        }
    }
}
function validateSessionAndAccounts(event, knownAccountIds) {
    const type = event.type;
    if (!(0, keywordCatalog_1.isMoneyEvent)(type)) {
        return null;
    }
    const accountId = event.account_id;
    if (!knownAccountIds.has(accountId)) {
        return { status: 400, error: 'UNKNOWN_ACCOUNT' };
    }
    if (type === 'TRANSFER' && event.rail === 'INTERNAL') {
        const cp = event.counterparty;
        if (!knownAccountIds.has(cp.account_id)) {
            return { status: 400, error: 'UNKNOWN_ACCOUNT' };
        }
    }
    return null;
}
