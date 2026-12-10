"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.collectReferencedFactKeywords = collectReferencedFactKeywords;
exports.evaluateCondition = evaluateCondition;
exports.evaluateRuleset = evaluateRuleset;
const keywordCatalog_1 = require("./keywordCatalog");
function collectReferencedFactKeywords(ruleset) {
    const result = new Set();
    function walk(cond) {
        if ('all' in cond) {
            cond.all.forEach(walk);
        }
        else if ('any' in cond) {
            cond.any.forEach(walk);
        }
        else if ('not' in cond) {
            walk(cond.not);
        }
        else if ('fact' in cond) {
            if ((0, keywordCatalog_1.isBuiltInOrFeature)(cond.fact)) {
                result.add(cond.fact);
            }
        }
    }
    for (const rule of ruleset.rules) {
        if (rule.enabled) {
            walk(rule.when);
        }
    }
    return result;
}
function getEventField(event, factKey) {
    if (!factKey.startsWith('event.'))
        return undefined;
    const path = factKey.slice('event.'.length).split('.');
    let cur = event;
    for (const seg of path) {
        if (cur === null || cur === undefined || typeof cur !== 'object' || Array.isArray(cur)) {
            return undefined;
        }
        cur = cur[seg];
    }
    return cur;
}
function resolveFactValue(factKey, event, computedFacts) {
    if (factKey.startsWith('event.')) {
        return getEventField(event, factKey);
    }
    if (factKey in computedFacts) {
        return computedFacts[factKey];
    }
    return undefined;
}
function evaluateCondition(cond, event, computedFacts) {
    if ('all' in cond) {
        return cond.all.every((c) => evaluateCondition(c, event, computedFacts));
    }
    if ('any' in cond) {
        return cond.any.some((c) => evaluateCondition(c, event, computedFacts));
    }
    if ('not' in cond) {
        return !evaluateCondition(cond.not, event, computedFacts);
    }
    const factVal = resolveFactValue(cond.fact, event, computedFacts);
    const isMissing = factVal === undefined || factVal === null;
    if (cond.op === 'is_missing') {
        return isMissing;
    }
    // Rule Language §1.4: For every operator except is_missing,
    // the leaf is false if the fact is missing, null, or of an incompatible type.
    if (isMissing) {
        return false;
    }
    const targetVal = cond.value;
    switch (cond.op) {
        case 'eq':
            return typeof factVal === typeof targetVal && factVal === targetVal;
        case 'neq':
            if (typeof factVal !== typeof targetVal)
                return false;
            return factVal !== targetVal;
        case 'gt':
            return typeof factVal === 'number' && typeof targetVal === 'number' && factVal > targetVal;
        case 'gte':
            return typeof factVal === 'number' && typeof targetVal === 'number' && factVal >= targetVal;
        case 'lt':
            return typeof factVal === 'number' && typeof targetVal === 'number' && factVal < targetVal;
        case 'lte':
            return typeof factVal === 'number' && typeof targetVal === 'number' && factVal <= targetVal;
        case 'in': {
            if (!Array.isArray(targetVal))
                return false;
            return targetVal.some((el) => typeof el === typeof factVal && el === factVal);
        }
        case 'not_in': {
            if (!Array.isArray(targetVal))
                return false;
            return !targetVal.some((el) => typeof el === typeof factVal && el === factVal);
        }
        case 'contains_any': {
            if (typeof factVal !== 'string' || !Array.isArray(targetVal))
                return false;
            const normalizedFact = factVal.normalize('NFC').toLowerCase();
            return targetVal.some((el) => typeof el === 'string' && normalizedFact.includes(el.normalize('NFC').toLowerCase()));
        }
    }
}
const DECISION_SEVERITY = {
    APPROVE: 1,
    HOLD: 2,
    DECLINE: 3,
};
function evaluateRuleset(ruleset, event, computedFacts) {
    const sortedRules = ruleset.rules
        .filter((r) => r.enabled)
        .slice()
        .sort((a, b) => {
        if (a.priority !== b.priority)
            return a.priority - b.priority;
        return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
    const matched = [];
    for (const rule of sortedRules) {
        if (evaluateCondition(rule.when, event, computedFacts)) {
            matched.push(rule);
            if (rule.stop) {
                break;
            }
        }
    }
    if (matched.length === 0) {
        return {
            decision: ruleset.default.decision,
            reason_codes: [ruleset.default.reason],
            matched_rules: [],
            freeze: false,
        };
    }
    let finalDecision = 'APPROVE';
    for (const r of matched) {
        if (DECISION_SEVERITY[r.then.decision] > DECISION_SEVERITY[finalDecision]) {
            finalDecision = r.then.decision;
        }
    }
    const reasons = [];
    for (const r of matched) {
        if (r.then.reason !== 'NONE' && !reasons.includes(r.then.reason)) {
            reasons.push(r.then.reason);
        }
    }
    if (reasons.length === 0) {
        reasons.push('NONE');
    }
    const freeze = finalDecision === 'DECLINE' &&
        matched.some((r) => r.then.decision === 'DECLINE' && r.then.freeze === true);
    return {
        decision: finalDecision,
        reason_codes: reasons,
        matched_rules: matched.map((r) => r.id),
        freeze,
    };
}
