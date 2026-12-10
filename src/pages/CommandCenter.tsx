import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Lock,
  Radio,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { ActivityChart } from '@/components/charts/ActivityChart';
import { DecisionChart } from '@/components/charts/DecisionChart';
import { EventDistribution } from '@/components/charts/EventDistribution';
import { Button } from '@/components/common/Button';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { MetricCard } from '@/components/common/MetricCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TransactionDrawer } from '@/components/transactions/TransactionDrawer';
import { useBackendHealth } from '@/hooks/useBackendHealth';
import { usePageEntryAnimation } from '@/hooks/useGSAPAnimations';
import { useSessionEvents } from '@/hooks/useSessionEvents';
import type { ObservedEventRecord } from '@/types/decisions';
import {
  extractActions,
  extractReasonCodes,
  formatCurrency,
  formatSeqId,
  sanitizeText,
} from '@/utils/formatCurrency';
import { formatDateTimeUtc, formatRelativeSeconds } from '@/utils/formatDate';

const CommandCenter: React.FC = () => {
  const { allVisibleEvents, observedEvents, showDemoData, activeSessionId } = useSessionEvents();
  const { healthQuery, currentProbe, healthHistory, lastSuccessfulHealthAt } = useBackendHealth();

  const pageRef = usePageEntryAnimation();
  const [selectedEntry, setSelectedEntry] = useState<ObservedEventRecord | null>(null);

  const backendOnline = Boolean(currentProbe?.available);

  const metrics = useMemo(() => {
    let approved = 0;
    let hold = 0;
    let declined = 0;
    const frozenAccounts = new Set<string>();

    for (const item of allVisibleEvents) {
      if (item.response.decision === 'APPROVE') approved += 1;
      else if (item.response.decision === 'HOLD') hold += 1;
      else if (item.response.decision === 'DECLINE') declined += 1;

      const actions = extractActions(item.response);
      if (
        actions.some((a) => a.toUpperCase().includes('FREEZE') || a.toUpperCase().includes('LOCK')) ||
        item.response.freeze_status === 'FROZEN'
      ) {
        if (item.request.account_id) frozenAccounts.add(item.request.account_id);
      }
    }

    const total = allVisibleEvents.length;
    return {
      total,
      approved,
      hold,
      declined,
      frozenCount: frozenAccounts.size,
      approvedPct: total > 0 ? `${((approved / total) * 100).toFixed(2)}% pass rate` : '0% pass rate',
      holdPct: total > 0 ? `${((hold / total) * 100).toFixed(2)}% review queue` : '0% review queue',
      declinedPct: total > 0 ? `${((declined / total) * 100).toFixed(2)}% blocked` : '0% blocked',
    };
  }, [allVisibleEvents]);

  const avgLatency = useMemo(() => {
    const valid = allVisibleEvents.map((e) => e.latencyMs).filter((ms) => ms > 0);
    if (valid.length === 0) return '—';
    const avg = valid.reduce((a, b) => a + b, 0) / valid.length;
    return `${avg.toFixed(1)}ms`;
  }, [allVisibleEvents]);

  const recentEvents = useMemo(() => allVisibleEvents.slice(0, 6), [allVisibleEvents]);

  const columns: DataTableColumn<ObservedEventRecord>[] = [
    {
      key: 'seq',
      header: 'SEQUENCE',
      render: (r) => (
        <span className="font-mono font-semibold text-[#55DDE0]">
          {formatSeqId(r.request.seq)}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'CUSTOMER',
      render: (r) => (
        <span className="font-mono text-[#F8F2EE]">{sanitizeText(r.request.customer_id)}</span>
      ),
    },
    {
      key: 'type',
      header: 'EVENT TYPE',
      render: (r) => (
        <span className="font-mono text-[#B9AAB5]">{sanitizeText(r.request.type)}</span>
      ),
    },
    {
      key: 'amount',
      header: 'AMOUNT',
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
    {
      key: 'reason',
      header: 'REASON',
      render: (r) => {
        const codes = extractReasonCodes(r.response);
        return (
          <span className="block max-w-[240px] truncate font-mono text-[11px] text-[#B9AAB5]">
            {codes[0] ?? sanitizeText(r.response.explanation)}
          </span>
        );
      },
    },
    {
      key: 'timestamp',
      header: 'TIMESTAMP',
      render: (r) => (
        <span className="font-mono text-[11px] text-[#887D8A]">
          {formatDateTimeUtc(r.request.ts)}
        </span>
      ),
    },
  ];

  return (
    <div ref={pageRef} className="space-y-5">
      {/* Header + Status Strip */}
      <div>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#FF6B9D]">
              REAL-TIME FRAUD & RISK TELEMETRY
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8F2EE]">
                Security Overview
              </h1>
              <StatusBadge
                label={showDemoData ? 'DEMO DATA INCLUDED' : 'LOCAL LIVE ONLY'}
                variant={showDemoData ? 'DEMO' : 'LIVE'}
              />
            </div>
            <p className="mt-0.5 text-xs text-[#B9AAB5]">
              Real time banking activity and fraud decision monitoring.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="vc-surface flex flex-wrap items-center gap-2.5 px-3 py-1.5 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-[#F8F2EE]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    backendOnline ? 'bg-[#43C99A]' : 'bg-[#EF6475]'
                  }`}
                />
                {backendOnline ? 'System Operational' : 'Backend Offline'}
              </span>
              <span className="text-[#3D3446]">|</span>
              <span className="text-[#B9AAB5]">
                Session: <span className="text-[#55DDE0]">{activeSessionId}</span>
              </span>
              <span className="text-[#3D3446]">|</span>
              <span className="text-[#887D8A]">
                Health:{' '}
                {lastSuccessfulHealthAt
                  ? formatRelativeSeconds(lastSuccessfulHealthAt)
                  : currentProbe?.checkedAt
                    ? formatRelativeSeconds(currentProbe.checkedAt)
                    : 'Pending'}
              </span>
            </div>

            <Button
              variant="neutral"
              size="sm"
              onClick={() => void healthQuery.refetch()}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${healthQuery.isFetching ? 'animate-spin' : ''}`} />
              Sync
            </Button>
          </div>
        </div>
        <div className="vc-horizon-rule mt-3" />
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricCard
          label="Total Events Processed"
          value={metrics.total.toLocaleString()}
          subLabel={showDemoData ? 'Demo + Local' : 'Local Session'}
          subAccentClass="text-[#43C99A]"
          icon={Zap}
          iconColorClass="text-[#B9AAB5]"
        />
        <MetricCard
          label="Approved Transactions"
          value={metrics.approved.toLocaleString()}
          subLabel={metrics.approvedPct}
          subAccentClass="text-[#43C99A]"
          dotColorClass="bg-[#43C99A]"
        />
        <MetricCard
          label="Transactions on Hold"
          value={metrics.hold.toLocaleString()}
          subLabel={metrics.holdPct}
          subAccentClass="text-[#F3B85D]"
          dotColorClass="bg-[#F3B85D]"
        />
        <MetricCard
          label="Declined Transactions"
          value={metrics.declined.toLocaleString()}
          subLabel={metrics.declinedPct}
          subAccentClass="text-[#EF6475]"
          dotColorClass="bg-[#EF6475]"
        />
        <MetricCard
          label="Frozen Accounts"
          value={metrics.frozenCount.toLocaleString()}
          subLabel="Observed freeze actions"
          subAccentClass="text-[#9B83CF]"
          icon={Lock}
          iconColorClass="text-[#FF6B9D]"
        />
        <MetricCard
          label="Backend Availability"
          value={backendOnline ? 'ONLINE' : currentProbe?.statusText ?? 'OFFLINE'}
          subLabel={currentProbe?.latencyMs ? `${currentProbe.latencyMs}ms latency` : 'GET /health'}
          subAccentClass={backendOnline ? 'text-[#55DDE0]' : 'text-[#EF6475]'}
          icon={Radio}
          iconColorClass={backendOnline ? 'text-[#55DDE0]' : 'text-[#EF6475]'}
          monoValue
        />
      </div>

      {/* Main Analytics Row (2/3 Timeline + 1/3 Decision Distribution) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <ActivityChart events={allVisibleEvents} />
        </div>
        <div className="lg:col-span-4">
          <DecisionChart events={allVisibleEvents} />
        </div>
      </div>

      {/* Secondary Analytics Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <EventDistribution events={allVisibleEvents} />

        <div className="vc-card flex flex-col justify-between p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#F8F2EE]">System Processing Activity</h3>
            <Activity className="h-3.5 w-3.5 text-[#55DDE0]" />
          </div>
          <div className="mt-3 space-y-2.5 font-mono text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#887D8A]">Live Submissions</span>
              <span className="text-[#43C99A]">{observedEvents.length} recorded</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#887D8A]">Avg Evaluation</span>
              <span className="text-[#F8F2EE]">{avgLatency}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#887D8A]">Health Probes</span>
              <span className="text-[#55DDE0]">{healthHistory.length} checks</span>
            </div>
          </div>
          <div className="mt-3 text-[10px] text-[#887D8A]">
            Measured strictly from local frontend API calls.
          </div>
        </div>
      </div>

      {/* Recent Banking Events Table */}
      <section className="vc-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3446]/70 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[#F8F2EE]">Recent Banking Events</h2>
              {showDemoData && <StatusBadge label="DEMO DATA" variant="DEMO" />}
            </div>
            <p className="mt-0.5 text-[11px] text-[#887D8A]">
              Observed stream of authorizations and rule evaluations. Click a row to inspect.
            </p>
          </div>

          <Link
            to="/transactions"
            className="inline-flex items-center gap-1 font-mono text-xs font-medium text-[#55DDE0] hover:underline"
          >
            View All Events
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <DataTable
          columns={columns}
          rows={recentEvents}
          rowKey={(r) => r.id}
          selectedRowId={selectedEntry?.id ?? null}
          onRowClick={(row) => setSelectedEntry(row)}
          emptyMessage="No banking events observed yet."
        />
      </section>

      {selectedEntry && (
        <div className="fixed inset-y-0 right-0 z-50 w-full max-w-lg shadow-2xl">
          <TransactionDrawer entry={selectedEntry} onClose={() => setSelectedEntry(null)} />
        </div>
      )}
    </div>
  );
};

export default CommandCenter;
