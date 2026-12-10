import React, { useMemo, useState } from 'react';
import { ArrowDownUp, Download } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TransactionDrawer } from '@/components/transactions/TransactionDrawer';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { usePageEntryAnimation } from '@/hooks/useGSAPAnimations';
import { useSessionEvents } from '@/hooks/useSessionEvents';
import type { ObservedEventRecord } from '@/types/decisions';
import { EVENT_TYPES } from '@/types/events';
import { formatCurrency, formatSeqId, sanitizeText } from '@/utils/formatCurrency';

const PAGE_SIZE = 8;

const TransactionMonitor: React.FC = () => {
  const { allVisibleEvents, showDemoData } = useSessionEvents();
  const pageRef = usePageEntryAnimation();

  const [query, setQuery] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('ALL');
  const [eventTypeFilter, setEventTypeFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);
  const [selectedEntry, setSelectedEntry] = useState<ObservedEventRecord | null>(
    () => allVisibleEvents.find((e) => e.response.decision === 'HOLD') ?? allVisibleEvents[0] ?? null,
  );

  const debouncedQuery = useDebouncedValue(query.trim().toLowerCase(), 200);

  const filtered = useMemo(() => {
    const list = allVisibleEvents.filter((entry) => {
      if (decisionFilter !== 'ALL' && entry.response.decision !== decisionFilter) return false;
      if (eventTypeFilter !== 'ALL' && entry.request.type !== eventTypeFilter) return false;
      if (dateFilter) {
        const d = String(entry.request.ts ?? entry.submittedAt).slice(0, 10);
        if (d !== dateFilter) return false;
      }
      if (debouncedQuery) {
        const txn = String(entry.request.transaction_id ?? '').toLowerCase();
        const cust = String(entry.request.customer_id ?? '').toLowerCase();
        const acc = String(entry.request.account_id ?? '').toLowerCase();
        const seq = String(entry.request.seq ?? '');
        if (
          !txn.includes(debouncedQuery) &&
          !cust.includes(debouncedQuery) &&
          !acc.includes(debouncedQuery) &&
          !seq.includes(debouncedQuery)
        ) {
          return false;
        }
      }
      return true;
    });

    list.sort((a, b) => {
      const diff = (Number(a.request.seq) || 0) - (Number(b.request.seq) || 0);
      return sortDir === 'asc' ? diff : -diff;
    });

    return list;
  }, [allVisibleEvents, decisionFilter, eventTypeFilter, dateFilter, debouncedQuery, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage],
  );

  const handleExportCsv = () => {
    const headers = [
      'sequence',
      'transaction_id',
      'customer_id',
      'account_id',
      'event_type',
      'amount',
      'decision',
      'timestamp',
      'source',
    ];
    const lines = [
      headers.join(','),
      ...filtered.map((r) =>
        [
          r.request.seq,
          sanitizeText(r.request.transaction_id, ''),
          sanitizeText(r.request.customer_id, ''),
          sanitizeText(r.request.account_id, ''),
          sanitizeText(r.request.type, ''),
          r.request.amount ?? '',
          r.response.decision,
          r.request.ts,
          r.source,
        ]
          .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
          .join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nightwatch-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setQuery('');
    setDecisionFilter('ALL');
    setEventTypeFilter('ALL');
    setDateFilter('');
    setPage(1);
  };

  const columns: DataTableColumn<ObservedEventRecord>[] = [
    {
      key: 'seq',
      header: 'SEQUENCE',
      render: (r) => <span className="font-mono text-[#B9AAB5]">{r.request.seq}</span>,
    },
    {
      key: 'txn',
      header: 'TRANSACTION ID',
      render: (r) => (
        <span className="font-mono font-semibold text-[#FF6B9D]">
          {sanitizeText(r.request.transaction_id, formatSeqId(r.request.seq))}
        </span>
      ),
    },
    {
      key: 'cust',
      header: 'CUSTOMER ID',
      render: (r) => (
        <span className="font-mono text-[#F8F2EE]">{sanitizeText(r.request.customer_id)}</span>
      ),
    },
    {
      key: 'acc',
      header: 'ACCOUNT ID',
      render: (r) => (
        <span className="font-mono text-[#B9AAB5]">{sanitizeText(r.request.account_id)}</span>
      ),
    },
    {
      key: 'type',
      header: 'EVENT TYPE',
      render: (r) => (
        <span className="font-mono text-[#55DDE0]">{sanitizeText(r.request.type)}</span>
      ),
    },
    {
      key: 'amount',
      header: 'AMOUNT',
      align: 'right',
      render: (r) => (
        <span className="font-mono text-[#F8F2EE]">
          {formatCurrency(r.request.amount, sanitizeText(r.request.currency, 'USD'))}
        </span>
      ),
    },
    {
      key: 'decision',
      header: 'DECISION',
      render: (r) => <StatusBadge label={r.response.decision} />,
    },
  ];

  return (
    <div ref={pageRef} className="space-y-4">
      {/* Top Search & Decision Filter Bar */}
      <div className="vc-card space-y-3 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchInput
            value={query}
            onChange={(v) => {
              setQuery(v);
              setPage(1);
            }}
            placeholder="Search Transaction ID, Customer ID, or Account ID..."
            className="w-full lg:max-w-md"
          />

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[11px] text-[#887D8A]">Decision:</span>
            {(['ALL', 'APPROVE', 'HOLD', 'DECLINE', 'ACK'] as const).map((dec) => (
              <button
                key={dec}
                type="button"
                onClick={() => {
                  setDecisionFilter(dec);
                  setPage(1);
                }}
                className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                  decisionFilter === dec
                    ? 'border-[#FF6B9D] bg-[#FF6B9D]/15 text-[#FF6B9D]'
                    : 'border-[#3D3446] bg-[#17151E] text-[#B9AAB5] hover:text-[#F8F2EE]'
                }`}
              >
                {dec}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3D3446]/50 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={eventTypeFilter}
              onChange={(e) => {
                setEventTypeFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by event type"
              className="rounded-lg border border-[#3D3446] bg-[#17151E] px-3 py-1.5 text-xs text-[#F8F2EE] focus:border-[#FF6B9D] focus:outline-none"
            >
              <option value="ALL">Event Type: All</option>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by date"
              className="rounded-lg border border-[#3D3446] bg-[#17151E] px-3 py-1.5 text-xs text-[#F8F2EE] focus:border-[#FF6B9D] focus:outline-none"
            />

            <Button
              variant="neutral"
              size="sm"
              onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
            >
              <ArrowDownUp className="h-3.5 w-3.5 text-[#55DDE0]" />
              Seq {sortDir === 'desc' ? '↓' : '↑'}
            </Button>

            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Clear
            </Button>
          </div>

          <Button variant="neutral" size="sm" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5 text-[#FF6B9D]" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Main Split: Observed Stream Table + Right GSAP Detail Drawer */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section
          className={`vc-card overflow-hidden ${
            selectedEntry ? 'lg:col-span-7 xl:col-span-8' : 'lg:col-span-12'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3446]/70 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <h1 className="font-display text-sm font-semibold text-[#F8F2EE]">
                Observed Transaction Stream
              </h1>
              <span className="rounded border border-[#3D3446] bg-[#302A36] px-2 py-0.5 font-mono text-[10px] text-[#B9AAB5]">
                {filtered.length} events
              </span>
              {showDemoData && <StatusBadge label="DEMO DATA" variant="DEMO" />}
            </div>
            <span className="font-mono text-[10px] text-[#55DDE0]">
              LOCAL + SESSION OBSERVATIONS
            </span>
          </div>

          <DataTable
            columns={columns}
            rows={pagedRows}
            rowKey={(r) => r.id}
            selectedRowId={selectedEntry?.id ?? null}
            onRowClick={(row) => setSelectedEntry(row)}
            minWidthClass="min-w-[680px]"
            emptyMessage="No transactions match the selected filters."
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3D3446]/60 bg-[#211B28] px-4 py-2.5 text-xs text-[#887D8A]">
            <span>
              Showing {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} transactions
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded border border-[#3D3446] bg-[#292330] px-2.5 py-1 text-xs text-[#F8F2EE] disabled:opacity-40"
              >
                Previous
              </button>
              <span className="rounded bg-[#FF6B9D] px-2.5 py-1 font-mono text-xs font-bold text-[#17151E]">
                {safePage}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded border border-[#3D3446] bg-[#292330] px-2.5 py-1 text-xs text-[#F8F2EE] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>

        {selectedEntry && (
          <div className="lg:col-span-5 xl:col-span-4">
            <TransactionDrawer
              entry={selectedEntry}
              onClose={() => setSelectedEntry(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default TransactionMonitor;
