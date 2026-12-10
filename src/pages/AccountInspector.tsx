import React, { useMemo, useState } from 'react';
import { Download, Info, Landmark } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { usePageEntryAnimation } from '@/hooks/useGSAPAnimations';
import { useSessionEvents } from '@/hooks/useSessionEvents';
import type { EventDataSource, ObservedEventRecord } from '@/types/decisions';
import {
  extractActions,
  extractBalanceAfter,
  formatCurrency,
  formatSeqId,
  sanitizeText,
} from '@/utils/formatCurrency';
import { formatDateTimeUtc } from '@/utils/formatDate';

interface AccountAggregate {
  accountId: string;
  customerId: string;
  currency: string;
  openingBalance: number | null;
  latestBalance: number | null;
  accountStatus: string | null;
  freezeStatus: string | null;
  lastSyncedAt: string | null;
  source: EventDataSource;
  events: ObservedEventRecord[];
}

function resolveDirection(entry: ObservedEventRecord): {
  label: string;
  variant: 'APPROVE' | 'HOLD' | 'DECLINE' | 'FREEZE' | 'MUTED';
  isCredit: boolean;
} {
  const actions = extractActions(entry.response);
  if (
    actions.some((a) => a.toUpperCase().includes('FREEZE') || a.toUpperCase().includes('LOCK')) ||
    entry.request.type.toUpperCase().includes('FREEZE')
  ) {
    return { label: 'Freeze Action', variant: 'FREEZE', isCredit: false };
  }
  if (entry.response.decision === 'DECLINE') {
    return { label: 'Declined', variant: 'DECLINE', isCredit: false };
  }
  if (entry.response.decision === 'HOLD') {
    return { label: 'Reserved', variant: 'HOLD', isCredit: false };
  }
  if (entry.request.type === 'SALARY_CREDIT' || entry.request.type === 'REMITTANCE_IN') {
    return { label: 'Credit', variant: 'APPROVE', isCredit: true };
  }
  if (typeof entry.request.amount === 'number' && entry.request.amount > 0) {
    return { label: 'Debit', variant: 'MUTED', isCredit: false };
  }
  return { label: 'Event', variant: 'MUTED', isCredit: false };
}

const AccountInspector: React.FC = () => {
  const { allVisibleEvents, showDemoData } = useSessionEvents();
  const pageRef = usePageEntryAnimation();

  const [searchInput, setSearchInput] = useState('');
  const [inspectedQuery, setInspectedQuery] = useState('');
  const [ledgerFilter, setLedgerFilter] = useState('');

  const accountMap = useMemo(() => {
    const map = new Map<string, AccountAggregate>();

    const chronological = [...allVisibleEvents].sort(
      (a, b) =>
        new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime() ||
        (Number(a.request.seq) || 0) - (Number(b.request.seq) || 0),
    );

    const ensure = (accId: string, custId: string, currency: string, source: EventDataSource) => {
      const existing = map.get(accId);
      if (existing) {
        if (existing.customerId === '—' && custId !== '—') existing.customerId = custId;
        if (source === 'BACKEND_LIVE') existing.source = 'BACKEND_LIVE';
        return existing;
      }
      const created: AccountAggregate = {
        accountId: accId,
        customerId: custId,
        currency,
        openingBalance: null,
        latestBalance: null,
        accountStatus: null,
        freezeStatus: null,
        lastSyncedAt: null,
        source,
        events: [],
      };
      map.set(accId, created);
      return created;
    };

    for (const entry of chronological) {
      const req = entry.request;
      const cur = sanitizeText(req.currency, 'USD');
      const cust = sanitizeText(req.customer_id);

      if (Array.isArray(req.accounts)) {
        for (const seed of req.accounts) {
          if (seed && typeof seed.account_id === 'string') {
            const agg = ensure(
              seed.account_id,
              sanitizeText(seed.customer_id, cust),
              sanitizeText(seed.currency, cur),
              entry.source,
            );
            if (typeof seed.opening_balance === 'number') {
              agg.openingBalance = seed.opening_balance;
            }
            if (typeof seed.status === 'string') {
              agg.accountStatus = seed.status;
            }
          }
        }
      }

      if (typeof req.account_id === 'string' && req.account_id.trim()) {
        const agg = ensure(req.account_id, cust, cur, entry.source);
        agg.events.unshift(entry);
        agg.lastSyncedAt = entry.submittedAt;

        if (typeof req.opening_balance === 'number') {
          agg.openingBalance = req.opening_balance;
        }

        const bal = extractBalanceAfter(entry.response);
        if (bal !== null) {
          agg.latestBalance = bal;
        }

        if (typeof entry.response.account_status === 'string') {
          agg.accountStatus = entry.response.account_status;
        }
        if (typeof entry.response.freeze_status === 'string') {
          agg.freezeStatus = entry.response.freeze_status;
        }

        const actions = extractActions(entry.response);
        if (
          actions.some(
            (a) => a.toUpperCase().includes('FREEZE') || a.toUpperCase().includes('LOCK'),
          )
        ) {
          agg.freezeStatus = 'FROZEN';
        }
      }
    }

    return map;
  }, [allVisibleEvents]);

  const accountList = useMemo(() => Array.from(accountMap.values()), [accountMap]);

  const activeAccount = useMemo(() => {
    const q = inspectedQuery.trim().toLowerCase();
    if (!q) return accountList[0] ?? null;
    return (
      accountList.find(
        (a) => a.accountId.toLowerCase().includes(q) || a.customerId.toLowerCase().includes(q),
      ) ?? null
    );
  }, [accountList, inspectedQuery]);

  const filteredHistory = useMemo(() => {
    if (!activeAccount) return [];
    const q = ledgerFilter.trim().toLowerCase();
    if (!q) return activeAccount.events;
    return activeAccount.events.filter((ev) => {
      const hay = `${ev.request.seq} ${ev.request.type} ${ev.request.counterparty ?? ''} ${ev.request.description ?? ''} ${ev.response.decision}`.toLowerCase();
      return hay.includes(q);
    });
  }, [activeAccount, ledgerFilter]);

  const handleInspectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInspectedQuery(searchInput);
  };

  const handleExportLedger = () => {
    if (!activeAccount) return;
    const blob = new Blob([JSON.stringify(activeAccount, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeAccount.accountId}-ledger.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const columns: DataTableColumn<ObservedEventRecord>[] = [
    {
      key: 'seq',
      header: 'SEQUENCE',
      render: (r) => (
        <span className="font-mono font-semibold text-[#FF6B9D]">
          {sanitizeText(r.request.transaction_id, formatSeqId(r.request.seq))}
        </span>
      ),
    },
    {
      key: 'ts',
      header: 'TIMESTAMP',
      render: (r) => (
        <span className="font-mono text-[11px] text-[#887D8A]">
          {formatDateTimeUtc(r.request.ts)}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'EVENT TYPE',
      render: (r) => <span className="font-mono text-[#F8F2EE]">{sanitizeText(r.request.type)}</span>,
    },
    {
      key: 'desc',
      header: 'DESCRIPTION',
      render: (r) => (
        <span className="block max-w-[240px] truncate text-[#B9AAB5]">
          {sanitizeText(
            r.request.counterparty,
            sanitizeText(r.request.description, sanitizeText(r.request.merchant, '—')),
          )}
        </span>
      ),
    },
    {
      key: 'dir',
      header: 'DIRECTION',
      render: (r) => {
        const dir = resolveDirection(r);
        return <StatusBadge label={dir.label} variant={dir.variant} />;
      },
    },
    {
      key: 'amount',
      header: 'AMOUNT',
      align: 'right',
      render: (r) => {
        const dir = resolveDirection(r);
        const cur = sanitizeText(r.request.currency, 'USD');
        const formatted = formatCurrency(r.request.amount, cur);
        if (typeof r.request.amount !== 'number') return <span className="font-mono text-[#887D8A]">—</span>;
        return (
          <span
            className={`font-mono font-semibold ${
              dir.isCredit ? 'text-[#55DDE0]' : 'text-[#F8F2EE]'
            }`}
          >
            {dir.isCredit ? `+${formatted}` : `-${formatted}`}
          </span>
        );
      },
    },
    {
      key: 'decision',
      header: 'DECISION',
      render: (r) => <StatusBadge label={r.response.decision} />,
    },
    {
      key: 'bal',
      header: 'BALANCE AFTER',
      align: 'right',
      render: (r) => {
        const bal = extractBalanceAfter(r.response);
        return (
          <span className="font-mono text-[#F8F2EE]">
            {bal !== null
              ? formatCurrency(bal, sanitizeText(r.request.currency, 'USD'))
              : '—'}
          </span>
        );
      },
    },
  ];

  return (
    <div ref={pageRef} className="space-y-5">
      {/* Top Search & Quick Select Bar */}
      <form
        onSubmit={handleInspectSubmit}
        className="vc-card flex flex-wrap items-center justify-between gap-3 p-4"
      >
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Search by Account ID (e.g. ACC-902184)"
            className="w-full sm:w-72"
          />

          {accountList.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#887D8A]">Quick Select:</span>
              <select
                value={activeAccount?.accountId ?? ''}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setInspectedQuery(e.target.value);
                }}
                aria-label="Quick select observed account"
                className="rounded-lg border border-[#3D3446] bg-[#17151E] px-3 py-1.5 font-mono text-xs text-[#F8F2EE] focus:border-[#FF6B9D] focus:outline-none"
              >
                {accountList.map((acc) => (
                  <option key={acc.accountId} value={acc.accountId}>
                    {acc.accountId} ({acc.customerId})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="pink" size="sm" type="submit">
            Inspect
          </Button>
          <Button variant="neutral" size="sm" onClick={handleExportLedger} disabled={!activeAccount}>
            <Download className="h-3.5 w-3.5 text-[#55DDE0]" />
            Export Ledger
          </Button>
        </div>
      </form>

      {!activeAccount ? (
        <EmptyState
          icon={Landmark}
          title="No matching observed account"
          description="Submit events with account_id or SESSION_START opening balances in Decision Workbench, or clear your search query."
        />
      ) : (
        <>
          {/* Account Summary Section */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h1 className="font-display text-lg font-bold text-[#F8F2EE]">Account Summary</h1>
                <span className="rounded border border-[#FF6B9D]/40 bg-[#302A36] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#FF6B9D]">
                  {activeAccount.accountId}
                </span>
                {showDemoData && <StatusBadge label="DEMO DATA" variant="DEMO" />}
              </div>
              {activeAccount.lastSyncedAt && (
                <span className="font-mono text-[11px] text-[#887D8A]">
                  LAST OBSERVED: {formatDateTimeUtc(activeAccount.lastSyncedAt)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="vc-card p-3.5">
                <div className="text-[11px] text-[#887D8A]">Account ID</div>
                <div className="mt-2 font-mono text-xs font-semibold text-[#F8F2EE]">
                  {activeAccount.accountId}
                </div>
              </div>

              <div className="vc-card p-3.5">
                <div className="text-[11px] text-[#887D8A]">Customer ID</div>
                <div className="mt-2 font-mono text-xs font-semibold text-[#F8F2EE]">
                  {activeAccount.customerId}
                </div>
              </div>

              <div className="vc-card p-3.5">
                <div className="text-[11px] text-[#887D8A]">Opening Balance</div>
                <div className="mt-2 font-mono text-sm font-semibold text-[#F8F2EE]">
                  {activeAccount.openingBalance !== null
                    ? formatCurrency(activeAccount.openingBalance, activeAccount.currency)
                    : 'Not observed'}
                </div>
              </div>

              <div className="rounded-lg border border-[#55DDE0]/50 bg-[#292330] p-3.5">
                <div className="text-[11px] text-[#55DDE0]">Latest Available Balance</div>
                <div className="mt-2 font-mono text-sm font-bold text-[#55DDE0]">
                  {activeAccount.latestBalance !== null
                    ? formatCurrency(activeAccount.latestBalance, activeAccount.currency)
                    : 'Not returned'}
                </div>
              </div>

              <div className="vc-card p-3.5">
                <div className="text-[11px] text-[#887D8A]">Account Status</div>
                <div className="mt-2">
                  <StatusBadge
                    label={activeAccount.accountStatus ?? 'OBSERVED'}
                    variant={activeAccount.accountStatus === 'FROZEN' ? 'FREEZE' : 'ACK'}
                    dot
                  />
                </div>
              </div>

              <div className="vc-card p-3.5">
                <div className="text-[11px] text-[#887D8A]">Freeze Status</div>
                <div className="mt-2">
                  <StatusBadge
                    label={activeAccount.freezeStatus ?? 'NOT REPORTED'}
                    variant={activeAccount.freezeStatus === 'FROZEN' ? 'FREEZE' : 'ACK'}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#887D8A]">
              <Info className="h-3.5 w-3.5 text-[#55DDE0]" />
              <span>
                Balances reflect actual backend responses and active session data. The frontend
                never independently calculates ledger balances.
              </span>
            </div>
          </section>

          {/* Transaction History */}
          <section className="vc-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3D3446]/70 px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-sm font-semibold text-[#F8F2EE]">
                  Observed Transaction History
                </h2>
                <span className="rounded border border-[#3D3446] bg-[#302A36] px-2 py-0.5 font-mono text-[10px] text-[#B9AAB5]">
                  {filteredHistory.length} EVENTS
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="hidden flex-wrap items-center gap-1.5 xl:flex">
                  <StatusBadge label="Credit" variant="APPROVE" />
                  <StatusBadge label="Debit" variant="MUTED" />
                  <StatusBadge label="Reserved" variant="HOLD" />
                  <StatusBadge label="Declined" variant="DECLINE" />
                  <StatusBadge label="Freeze Action" variant="FREEZE" />
                </div>
                <SearchInput
                  value={ledgerFilter}
                  onChange={setLedgerFilter}
                  placeholder="Filter ledger..."
                  className="w-full sm:w-52"
                />
              </div>
            </div>

            <DataTable
              columns={columns}
              rows={filteredHistory}
              rowKey={(r) => r.id}
              minWidthClass="min-w-[880px]"
              emptyMessage="No observed transactions match this filter."
            />
          </section>
        </>
      )}
    </div>
  );
};

export default AccountInspector;
