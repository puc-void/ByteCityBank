"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.compileRule = compileRule;
exports.compileRuleset = compileRuleset;
const keywordCatalog_1 = require("./keywordCatalog");
const compiledRuleCache = new Map();
function parseOutcome(text) {
    const lower = text.toLowerCase();
    let decision = null;
    if (/\bdecline\s+it\b|\bdecline\b/.test(lower))
        decision = 'DECLINE';
    else if (/\bhold\s+it\b|\bhold\b/.test(lower))
        decision = 'HOLD';
    else if (/\bapprove\s+it\b|\bapprove\b/.test(lower))
        decision = 'APPROVE';
    if (!decision)
        return null;
    let reason = null;
    if (/account takeover/.test(lower))
        reason = 'ACCOUNT_TAKEOVER';
    else if (/mule activity/.test(lower))
        reason = 'MULE_ACTIVITY';
    else if (/social engineering scam/.test(lower))
        reason = 'SOCIAL_ENGINEERING_SCAM';
    else if (/card testing/.test(lower))
        reason = 'CARD_TESTING';
    else if (/dormant reactivation/.test(lower))
        reason = 'DORMANT_REACTIVATION';
    else if (/no fraud reason/.test(lower))
        reason = 'NONE';
    if (!reason)
        return null;
    const freeze = decision === 'DECLINE' && /freeze the account/.test(lower);
    let stop = null;
    if (/don't check any further rules|do not check any further rules/.test(lower))
        stop = true;
    else if (/keep checking the rest/.test(lower))
        stop = false;
    if (stop === null)
        return null;
    // Split condition from outcome
    let conditionText = text.trim();
    // Case 1: "If <cond>, then <outcome>." or "If <cond>, <outcome>."
    const thenIdx = lower.indexOf(', then ');
    if (thenIdx !== -1 && lower.startsWith('if ')) {
        conditionText = text.slice(3, thenIdx).trim();
    }
    else if (lower.startsWith('if ')) {
        const outcomeMatch = /\b(approve it|hold it|decline it)\b/i.exec(text);
        if (outcomeMatch && outcomeMatch.index > 3) {
            conditionText = text.slice(3, outcomeMatch.index).replace(/,\s*$/, '').trim();
        }
    }
    else {
        // Case 2: Outcome first: "<outcome> when/if <cond>. Once that matches, <stop>."
        const whenMatch = /\b(when|if)\b\s+(three things come together:|two things come together:|four things come together:)?/i.exec(text);
        if (whenMatch) {
            let rest = text.slice(whenMatch.index + whenMatch[0].length).trim();
            rest = rest.replace(/\.\s*(once that matches|and don't check|and keep checking).*$/i, '').trim();
            rest = rest.replace(/,\s*(and don't check|and keep checking).*$/i, '').trim();
            if (whenMatch[2]) {
                rest = `${whenMatch[2]} ${rest}`;
            }
            conditionText = rest;
        }
    }
    return {
        outcome: { decision, reason, freeze, stop },
        conditionText: conditionText.replace(/\.$/, '').trim(),
    };
}
function parseTypedValue(raw) {
    const s = raw.trim().replace(/[.,;]+$/, '').trim();
    if (/^the number (-?\d+)$/i.test(s)) {
        return Number(RegExp.$1);
    }
    if (/^the string "([^"]*)"$/i.test(s)) {
        return RegExp.$1;
    }
    if (/^"([^"]*)"$/.test(s)) {
        return RegExp.$1;
    }
    if (/^-?\d+$/.test(s)) {
        return Number(s);
    }
    if (/^true$/i.test(s))
        return true;
    if (/^false$/i.test(s))
        return false;
    if (/^null$/i.test(s))
        return null;
    // Published enum plain words
    const lower = s.toLowerCase();
    if (lower.includes('rtgs'))
        return 'RTGS';
    if (lower.includes('npsb'))
        return 'NPSB';
    if (lower.includes('beftn'))
        return 'BEFTN';
    if (lower.includes('internal'))
        return 'INTERNAL';
    if (lower.includes('elderly'))
        return 'ELDERLY';
    if (lower.includes('salaried'))
        return 'SALARIED';
    if (lower.includes('student'))
        return 'STUDENT';
    if (lower.includes('business'))
        return 'BUSINESS';
    if (lower.includes('expat'))
        return 'EXPAT_FAMILY';
    if (lower.includes('general'))
        return 'GENERAL';
    if (lower.includes('60 or more') || lower === '60+')
        return '60+';
    if (lower === 'online')
        return 'ONLINE';
    if (lower === 'pos')
        return 'POS';
    if (lower === 'fraud')
        return 'FRAUD';
    if (lower === 'legit')
        return 'LEGIT';
    if (lower === 'transfer')
        return 'TRANSFER';
    if (lower === 'mfs cash-out' || lower === 'mfs cashout')
        return 'MFS_CASHOUT';
    if (lower === 'card payment')
        return 'CARD_TXN';
    if (lower === 'bill payment')
        return 'BILL_PAY';
    if (lower === 'login')
        return 'LOGIN';
    if (lower === 'sim swap')
        return 'SIM_SWAP';
    return s;
}
function parseListValues(raw) {
    const items = [];
    // Extract quoted strings or comma/or separated items
    const parts = raw.split(/,\s*|\s+or\s+|\s+and\s+/i).map((p) => p.trim()).filter(Boolean);
    for (const p of parts) {
        items.push(parseTypedValue(p));
    }
    return items;
}
function matchFactKeyword(clause) {
    const c = clause.toLowerCase();
    // Features (check specific patterns before generic ones)
    if (/sim.*swap|latest sim swap/.test(c) && /minute|ago/.test(c))
        return 'f.mins_since_sim_swap';
    if (/device change/.test(c) && /minute|ago/.test(c))
        return 'f.mins_since_device_change';
    if (/password reset/.test(c) && /minute|ago/.test(c))
        return 'f.mins_since_reset';
    if (/failed.*log\s*in|failed to log in/.test(c)) {
        if (/20 minutes/.test(c))
            return 'f.failed_logins_20m';
        if (/25 minutes/.test(c))
            return 'f.failed_25m';
        if (/30 minutes/.test(c))
            return 'f.failed_logins_30m';
        if (/45 minutes/.test(c))
            return 'f.failed_logins_45m';
        if (/60 minutes/.test(c))
            return 'f.failed_logins_60m';
        if (/minute|ago/.test(c))
            return 'f.mins_since_fail';
    }
    if (/successful.*log\s*in|logged in/.test(c) && /minute|ago/.test(c))
        return 'f.mins_since_login';
    if (/outgoing payment/.test(c)) {
        if (/sum|total/.test(c)) {
            if (/15 minutes/.test(c))
                return 'f.out_sum_15m';
            if (/30 minutes/.test(c))
                return /including/.test(c) ? 'f.out_sum_30m_inc' : 'f.out_sum_30m';
            if (/60 minutes/.test(c))
                return 'f.out_sum_60m';
            if (/90 minutes/.test(c))
                return 'f.out_sum_90m';
        }
        if (/10 minutes/.test(c))
            return 'f.out_count_10m';
        if (/15 minutes/.test(c))
            return 'f.out_count_15m';
        if (/20 minutes/.test(c))
            return 'f.out_count_20m';
        if (/25 minutes/.test(c))
            return 'f.out_count_25m';
        if (/30 minutes/.test(c))
            return 'f.out_count_30m';
        if (/60 minutes/.test(c))
            return 'f.out_cnt_60m';
        if (/minute|ago/.test(c))
            return 'f.mins_since_out';
    }
    if (/never paid before/.test(c) && /sum|total/.test(c) && /90 minutes/.test(c))
        return 'f.out_new_sum_90m';
    if (/different.*agent|mfs agent/.test(c) && /90 minutes/.test(c))
        return 'f.agents_90m';
    if (/bill payment/.test(c) && /20 minutes/.test(c))
        return 'f.bills_20m';
    if (/mfs cash-out/.test(c)) {
        if (/largest|max/.test(c) && /45 minutes/.test(c))
            return 'f.cash_max_45m';
        if (/customer/.test(c) && /60 minutes/.test(c))
            return 'f.cash_count_60m';
        if (/10 minutes/.test(c))
            return 'f.cashouts_10m';
    }
    if (/card payment/.test(c)) {
        if (/at most 100|100 taka or less/.test(c) && /10 minutes/.test(c))
            return 'f.small_card_10m';
        if (/largest|max/.test(c) && /120 minutes/.test(c))
            return 'f.card_max_120m';
        if (/largest|max/.test(c) && /30 minutes/.test(c))
            return 'f.card_max_30m';
        if (/5 minutes/.test(c))
            return 'f.card_cnt_5m';
        if (/10 minutes/.test(c))
            return 'f.card_count_10m';
        if (/15 minutes/.test(c))
            return 'f.card_txn_15m';
        if (/30 minutes/.test(c))
            return 'f.card_30m';
    }
    if (/different.*account|different.*sender|different.*payer/.test(c) && /payee/.test(c)) {
        if (/15 minutes/.test(c))
            return 'f.senders_15m';
        if (/30 minutes/.test(c))
            return 'f.cp_senders_30m';
        if (/60 minutes/.test(c))
            return /not count|does not count/.test(c) ? 'f.payers_60m' : 'f.senders_to_cp_60m';
    }
    if (/different.*customer/.test(c) && /device/.test(c) && /60 minutes/.test(c))
        return 'f.dev_people_60m';
    if (/different.*device/.test(c) && /60 minutes/.test(c))
        return 'f.devices_60m';
    if (/failed.*login/.test(c) && /device/.test(c) && /30 minutes/.test(c))
        return 'f.dev_fail_30m';
    if (/at least 10000/.test(c) && /device/.test(c) && /60 minutes/.test(c))
        return 'f.dev_big_60m';
    if (/largest.*transfer/.test(c) && /60 minutes/.test(c))
        return 'f.tr_max_60m';
    if (/last.*memo|latest.*memo/.test(c))
        return /cash-out/.test(c) ? 'f.last_out_memo' : 'f.last_memo';
    if (/last.*reset method|latest.*reset/.test(c))
        return 'f.last_reset_method';
    if (/new device.*latest device change/.test(c))
        return 'f.new_device';
    // Built-in facts
    if (/never paid before|payee.*is new|whether the payee is new/.test(c))
        return 'counterparty.is_new';
    if (/confirmed.*fraud|fraudster/.test(c))
        return 'counterparty.confirmed_fraud';
    if (/first paid this payee|days ago/.test(c))
        return 'counterparty.first_seen_days';
    if (/added.*beneficiary/.test(c))
        return 'counterparty.mins_since_beneficiary_add';
    if (/available balance|could still spend/.test(c))
        return 'account.balance';
    if (/hour.*dhaka|hour of/.test(c))
        return 'txn.hour';
    if (/home.*geo|usual city/.test(c) && /whether|same as/.test(c))
        return 'txn.geo_is_home';
    if (/percent.*monthly|monthly.*avg/.test(c))
        return 'txn.amount_pct_of_monthly_avg';
    // Event fields
    if (/the amount|amount is/.test(c))
        return 'event.amount';
    if (/memo/.test(c))
        return 'event.memo';
    if (/rail|sent by/.test(c))
        return 'event.rail';
    if (/segment|elderly customer|salaried|student/.test(c))
        return 'event.customer.segment';
    if (/age band|aged/.test(c))
        return 'event.customer.age_band';
    if (/account age/.test(c))
        return 'event.customer.account_age_days';
    if (/last active|inactive/.test(c))
        return 'event.customer.last_active_days';
    if (/average monthly outgoing/.test(c))
        return 'event.customer.avg_monthly_out';
    if (/usual city or district|home geo/.test(c))
        return 'event.customer.home_geo';
    if (/merchant.*country/.test(c))
        return 'event.merchant.country';
    if (/merchant.*category|what the merchant sells/.test(c))
        return 'event.merchant.category';
    if (/the merchant\b/.test(c))
        return 'event.merchant.id';
    if (/entry mode|online|pos/.test(c))
        return 'event.entry_mode';
    if (/biller category|kind of bill/.test(c))
        return 'event.biller_category';
    if (/source country|remittance came from/.test(c))
        return 'event.source_country';
    if (/who paid the salary/.test(c))
        return 'event.source';
    if (/payee.*bank/.test(c))
        return 'event.counterparty.bank';
    if (/payee.*name/.test(c))
        return 'event.counterparty.name';
    if (/payee.*account/.test(c))
        return 'event.counterparty.account_id';
    if (/mfs agent|agent/.test(c))
        return 'event.agent_id';
    if (/card used|the card\b/.test(c))
        return 'event.card_id';
    if (/reset method/.test(c))
        return 'event.method';
    if (/device before/.test(c))
        return 'event.old_device_id';
    if (/device after/.test(c))
        return 'event.new_device_id';
    if (/device/.test(c))
        return 'event.device_id';
    if (/geo|city|district/.test(c))
        return 'event.geo';
    if (/event type/.test(c))
        return 'event.type';
    return null;
}
function parseLeafCondition(clause) {
    const c = clause.trim();
    const lower = c.toLowerCase();
    // Empty condition / empty list conventions (§1.7)
    if (/all of an empty list of conditions are met/.test(lower)) {
        return { all: [] };
    }
    if (/any of an empty list of conditions/.test(lower)) {
        return { any: [] };
    }
    // "it's a transfer to a payee they/this customer has never paid before"
    if (/it's a transfer to a payee .*never paid before/.test(lower) || /is a transfer to a payee .*never paid before/.test(lower)) {
        return { fact: 'counterparty.is_new', op: 'eq', value: true };
    }
    const fact = matchFactKeyword(c);
    if (!fact)
        return null;
    // Missing
    if (/is missing or null/.test(lower)) {
        return { fact, op: 'is_missing' };
    }
    // contains_any
    if (/contains any of these,?\s*ignoring case:\s*(.+)$/i.test(c)) {
        const listStr = RegExp.$1;
        const vals = parseListValues(listStr).map((v) => String(v));
        return { fact, op: 'contains_any', value: vals };
    }
    // in / not_in
    if (/is none of(?: these)?:\s*(.+)$/i.test(c) || /is none of\s+(.+)$/i.test(c)) {
        const vals = /empty list/.test(lower) ? [] : parseListValues(RegExp.$1);
        return { fact, op: 'not_in', value: vals };
    }
    if (/is one of(?: these)?:\s*(.+)$/i.test(c) || /is one of\s+(.+)$/i.test(c)) {
        const vals = /empty list/.test(lower) ? [] : parseListValues(RegExp.$1);
        return { fact, op: 'in', value: vals };
    }
    // Boundaries (§1.7): gte, lte, gt, lt
    const numMatch = /(-?\d+)\s*(?:taka|minutes|minute|days)?(?:\s+ago)?/i;
    if (/(\d+)\s*(?:minutes\s+ago\s+)?or more|at least\s+(-?\d+)/i.test(lower)) {
        const m = /(-?\d+)\s*(?:taka|minutes|minute|days)?\s*(?:ago\s+)?or more|at least\s+(-?\d+)/i.exec(lower);
        const val = Number(m?.[1] ?? m?.[2]);
        return { fact, op: 'gte', value: val };
    }
    if (/(-?\d+)\s*(?:taka|minutes|minute|days)?\s*(?:ago\s+)?or less|no more than\s+(-?\d+)|at most\s+(-?\d+)/i.test(lower)) {
        const m = /(-?\d+)\s*(?:taka|minutes|minute|days)?\s*(?:ago\s+)?or less|no more than\s+(-?\d+)|at most\s+(-?\d+)/i.exec(lower);
        const val = Number(m?.[1] ?? m?.[2] ?? m?.[3]);
        return { fact, op: 'lte', value: val };
    }
    if (/more than\s+(-?\d+)/i.test(lower)) {
        const m = /more than\s+(-?\d+)/i.exec(lower);
        return { fact, op: 'gt', value: Number(m[1]) };
    }
    if (/less than\s+(-?\d+)/i.test(lower)) {
        const m = /less than\s+(-?\d+)/i.exec(lower);
        return { fact, op: 'lt', value: Number(m[1]) };
    }
    // neq
    if (/(?:is not equal to|is something other than)\s+(.+)$/i.test(c)) {
        return { fact, op: 'neq', value: parseTypedValue(RegExp.$1) };
    }
    // eq
    if (/(?:equals|is equal to|\bis)\s+(.+)$/i.test(c)) {
        const rhs = RegExp.$1;
        if (numMatch.test(rhs) && !rhs.includes('"')) {
            // handle e.g. "the number 1" or plain number
            return { fact, op: 'eq', value: parseTypedValue(rhs) };
        }
        return { fact, op: 'eq', value: parseTypedValue(rhs) };
    }
    return null;
}
function splitTopLevel(text, sepRegex) {
    // Split on top-level connectors while respecting quotes
    const parts = [];
    let inQuotes = false;
    let parenDepth = 0;
    let lastIdx = 0;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === '"')
            inQuotes = !inQuotes;
        else if (!inQuotes) {
            if (ch === '(')
                parenDepth++;
            else if (ch === ')' && parenDepth > 0)
                parenDepth--;
            else if (parenDepth === 0) {
                const sub = text.slice(i);
                const m = sepRegex.exec(sub);
                if (m && m.index === 0) {
                    parts.push(text.slice(lastIdx, i).trim());
                    i += m[0].length - 1;
                    lastIdx = i + 1;
                }
            }
        }
    }
    parts.push(text.slice(lastIdx).trim());
    return parts.filter(Boolean);
}
function parseCondition(raw) {
    let s = raw.trim().replace(/^[,.\s]+|[,.\s]+$/g, '');
    if (!s)
        return null;
    // "it is not the case that ..."
    if (/^it is not the case that\s+/i.test(s)) {
        const inner = parseCondition(s.replace(/^it is not the case that\s+/i, ''));
        return inner ? { not: inner } : null;
    }
    // "all of these: ..." or "three things come together: ..."
    if (/^(?:all of these|two things come together|three things come together|four things come together|five things come together):\s*/i.test(s)) {
        const rest = s.replace(/^(?:all of these|two things come together|three things come together|four things come together|five things come together):\s*/i, '');
        const parts = splitTopLevel(rest, /^(?:,\s*and\s+|,\s*|\s+and\s+)/i);
        const children = [];
        for (const p of parts) {
            const c = parseCondition(p);
            if (!c)
                return null;
            children.push(c);
        }
        return { all: children };
    }
    // "any one of these: ..."
    if (/^any one of these:\s*/i.test(s)) {
        const rest = s.replace(/^any one of these:\s*/i, '');
        const parts = splitTopLevel(rest, /^(?:,\s*or\s+|,\s*|\s+or\s+(?!more\b|less\b))/i);
        const children = [];
        for (const p of parts) {
            const c = parseCondition(p);
            if (!c)
                return null;
            children.push(c);
        }
        return { any: children };
    }
    // Handle "and on top of both of those ..." (Night 0 R-ATO-02 pattern)
    const onTopParts = splitTopLevel(s, /^,\s*and on top of (?:both|all) of those\s+/i);
    if (onTopParts.length > 1) {
        const children = [];
        for (const p of onTopParts) {
            const c = parseCondition(p);
            if (!c)
                return null;
            children.push(c);
        }
        // Flatten nested all if first part is already an all
        const flattened = [];
        for (const ch of children) {
            if ('all' in ch)
                flattened.push(...ch.all);
            else
                flattened.push(ch);
        }
        return { all: flattened };
    }
    // Handle ", and " at top level (when not inside "either ... or ...")
    if (!/^either\s+/i.test(s)) {
        const andParts = splitTopLevel(s, /^(?:,\s*and\s+|\s+and\s+)/i);
        if (andParts.length > 1) {
            const children = [];
            for (const p of andParts) {
                const c = parseCondition(p);
                if (!c)
                    return null;
                children.push(c);
            }
            if (children.length === 1)
                return children[0];
            return { all: children };
        }
    }
    // Handle "either X or Y"
    if (/^either\s+/i.test(s)) {
        const rest = s.replace(/^either\s+/i, '');
        const orParts = splitTopLevel(rest, /^(?:,\s*or\s+|\s+or\s+(?!more\b|less\b))/i);
        if (orParts.length > 1) {
            const children = [];
            for (const p of orParts) {
                const c = parseCondition(p);
                if (!c)
                    return null;
                children.push(c);
            }
            return { any: children };
        }
    }
    // Handle "both X and Y"
    if (/^both\s+/i.test(s)) {
        const rest = s.replace(/^both\s+/i, '');
        const andParts = splitTopLevel(rest, /^(?:,\s*and\s+|\s+and\s+)/i);
        if (andParts.length > 1) {
            const children = [];
            for (const p of andParts) {
                const c = parseCondition(p);
                if (!c)
                    return null;
                children.push(c);
            }
            return { all: children };
        }
    }
    return parseLeafCondition(s);
}
function validateCompiledCondition(cond) {
    if ('all' in cond) {
        return Array.isArray(cond.all) && cond.all.every(validateCompiledCondition);
    }
    if ('any' in cond) {
        return Array.isArray(cond.any) && cond.any.every(validateCompiledCondition);
    }
    if ('not' in cond) {
        return validateCompiledCondition(cond.not);
    }
    if ('fact' in cond && 'op' in cond) {
        const validOps = new Set([
            'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'not_in', 'contains_any', 'is_missing',
        ]);
        return typeof cond.fact === 'string' && validOps.has(cond.op) && (0, keywordCatalog_1.isKnownFactKeyword)(cond.fact);
    }
    return false;
}
async function compileWithGemini(rule) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey)
        return null;
    const prompt = `Convert this fraud rule into JSON matching:
{"when": <Condition>, "then": {"decision": "APPROVE"|"HOLD"|"DECLINE", "reason": "ACCOUNT_TAKEOVER"|"MULE_ACTIVITY"|"SOCIAL_ENGINEERING_SCAM"|"CARD_TESTING"|"DORMANT_REACTIVATION"|"NONE", "freeze": boolean}, "stop": boolean}
Condition is one of:
- {"fact": "<keyword>", "op": "eq"|"neq"|"gt"|"gte"|"lt"|"lte"|"in"|"not_in"|"contains_any"|"is_missing", "value": <val>}
- {"all": [<Condition>, ...]}
- {"any": [<Condition>, ...]}
- {"not": <Condition>}
Rule text: ${JSON.stringify(rule.text)}
Return ONLY valid JSON.`;
    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3500);
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseMimeType: 'application/json', temperature: 0 },
            }),
        });
        clearTimeout(timeout);
        if (!res.ok)
            return null;
        const data = (await res.json());
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText)
            return null;
        const parsed = JSON.parse(rawText);
        if (!parsed.when || !parsed.then || typeof parsed.stop !== 'boolean')
            return null;
        return parsed;
    }
    catch {
        return null;
    }
}
async function compileRule(rule) {
    const cached = compiledRuleCache.get(rule.text);
    if (cached) {
        return {
            id: rule.id,
            priority: rule.priority,
            enabled: rule.enabled,
            when: cached.when,
            then: cached.then,
            stop: cached.stop,
        };
    }
    const parsedOutcome = parseOutcome(rule.text);
    if (parsedOutcome) {
        const cond = parseCondition(parsedOutcome.conditionText);
        if (cond && validateCompiledCondition(cond)) {
            const compiledCore = {
                when: cond,
                then: parsedOutcome.outcome,
                stop: parsedOutcome.outcome.stop,
            };
            compiledRuleCache.set(rule.text, compiledCore);
            return {
                id: rule.id,
                priority: rule.priority,
                enabled: rule.enabled,
                ...compiledCore,
            };
        }
    }
    // Fallback to Gemini API if configured
    const llmCompiled = await compileWithGemini(rule);
    if (llmCompiled) {
        compiledRuleCache.set(rule.text, llmCompiled);
        return {
            id: rule.id,
            priority: rule.priority,
            enabled: rule.enabled,
            ...llmCompiled,
        };
    }
    return null;
}
async function compileRuleset(raw) {
    const compiledRules = [];
    for (const r of raw.rules) {
        const compiled = await compileRule(r);
        if (!compiled) {
            return null;
        }
        compiledRules.push(compiled);
    }
    return {
        version: raw.version,
        default: raw.default,
        rules: compiledRules,
    };
}
