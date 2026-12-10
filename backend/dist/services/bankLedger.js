"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BankLedger = void 0;
const timeUtils_1 = require("../utils/timeUtils");
class BankLedger {
    holdCapacityPerHour;
    accounts = new Map();
    openHolds = new Map();
    hourlyHoldCount = new Map();
    confirmedFraudPayees = new Set();
    constructor(initialAccounts, holdCapacityPerHour) {
        this.holdCapacityPerHour = holdCapacityPerHour;
        for (const acc of initialAccounts) {
            this.accounts.set(acc.account_id, {
                account_id: acc.account_id,
                customer_id: acc.customer_id,
                balance: acc.balance,
                frozen: false,
            });
        }
    }
    getAccount(accountId) {
        return this.accounts.get(accountId);
    }
    hasAccount(accountId) {
        return this.accounts.has(accountId);
    }
    credit(accountId, amount) {
        const acc = this.accounts.get(accountId);
        acc.balance += amount;
        return acc.balance;
    }
    debit(accountId, amount) {
        const acc = this.accounts.get(accountId);
        acc.balance -= amount;
        return acc.balance;
    }
    freezeAccount(accountId) {
        const acc = this.accounts.get(accountId);
        if (acc) {
            acc.frozen = true;
        }
    }
    canAcceptHold(tsMs) {
        const key = (0, timeUtils_1.getDhakaHourKey)(tsMs);
        const used = this.hourlyHoldCount.get(key) ?? 0;
        return used < this.holdCapacityPerHour;
    }
    reserveHold(seq, accountId, customerId, amount, tsMs, isInternalTransfer, counterpartyAccountId) {
        const acc = this.accounts.get(accountId);
        acc.balance -= amount;
        const hourKey = (0, timeUtils_1.getDhakaHourKey)(tsMs);
        this.hourlyHoldCount.set(hourKey, (this.hourlyHoldCount.get(hourKey) ?? 0) + 1);
        this.openHolds.set(seq, {
            seq,
            account_id: accountId,
            customer_id: customerId,
            amount,
            is_internal_transfer: isInternalTransfer,
            counterparty_account_id: counterpartyAccountId,
            resolved: false,
        });
        return acc.balance;
    }
    applyAnalystVerdict(refSeq, verdict, referencedTransferPayee) {
        if (verdict === 'FRAUD' && referencedTransferPayee) {
            this.confirmedFraudPayees.add(referencedTransferPayee);
        }
        const hold = this.openHolds.get(refSeq);
        if (!hold || hold.resolved) {
            return;
        }
        hold.resolved = true;
        if (verdict === 'FRAUD') {
            // Release reserved amount back to sender
            const sender = this.accounts.get(hold.account_id);
            if (sender) {
                sender.balance += hold.amount;
            }
        }
        else if (verdict === 'LEGIT') {
            // Capture debit; if INTERNAL transfer, credit receiving A- account
            if (hold.is_internal_transfer && hold.counterparty_account_id) {
                const receiver = this.accounts.get(hold.counterparty_account_id);
                if (receiver) {
                    receiver.balance += hold.amount;
                }
            }
        }
    }
}
exports.BankLedger = BankLedger;
