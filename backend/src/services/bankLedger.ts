import { AccountConfig, AccountState, OpenHold } from '../types';
import { getDhakaHourKey } from '../utils/timeUtils';

export class BankLedger {
  private accounts = new Map<string, AccountState>();
  private openHolds = new Map<number, OpenHold>();
  private hourlyHoldCount = new Map<string, number>();
  public readonly confirmedFraudPayees = new Set<string>();

  constructor(
    initialAccounts: AccountConfig[],
    private readonly holdCapacityPerHour: number,
  ) {
    for (const acc of initialAccounts) {
      this.accounts.set(acc.account_id, {
        account_id: acc.account_id,
        customer_id: acc.customer_id,
        balance: acc.balance,
        frozen: false,
      });
    }
  }

  getAccount(accountId: string): AccountState | undefined {
    return this.accounts.get(accountId);
  }

  hasAccount(accountId: string): boolean {
    return this.accounts.has(accountId);
  }

  credit(accountId: string, amount: number): number {
    const acc = this.accounts.get(accountId)!;
    acc.balance += amount;
    return acc.balance;
  }

  debit(accountId: string, amount: number): number {
    const acc = this.accounts.get(accountId)!;
    acc.balance -= amount;
    return acc.balance;
  }

  freezeAccount(accountId: string): void {
    const acc = this.accounts.get(accountId);
    if (acc) {
      acc.frozen = true;
    }
  }

  canAcceptHold(tsMs: number): boolean {
    const key = getDhakaHourKey(tsMs);
    const used = this.hourlyHoldCount.get(key) ?? 0;
    return used < this.holdCapacityPerHour;
  }

  reserveHold(
    seq: number,
    accountId: string,
    customerId: string,
    amount: number,
    tsMs: number,
    isInternalTransfer: boolean,
    counterpartyAccountId?: string,
  ): number {
    const acc = this.accounts.get(accountId)!;
    acc.balance -= amount;

    const hourKey = getDhakaHourKey(tsMs);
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

  applyAnalystVerdict(
    refSeq: number,
    verdict: 'FRAUD' | 'LEGIT',
    referencedTransferPayee?: string,
  ): void {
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
    } else if (verdict === 'LEGIT') {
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

