import React, { useMemo } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import type { ObservedEventRecord } from '@/types/decisions';
import { extractReasonCodes } from '@/utils/formatCurrency';

interface EventDistributionProps {
  events: ObservedEventRecord[];
}

export const EventDistribution: React.FC<EventDistributionProps> = React.memo(({ events }) => {
  const total = events.length;

  const typeRows = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of events) {
      const k = String(item.request.type);
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([type, count]) => ({
        type,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [events, total]);

  const reasonRows = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of events) {
      if (item.response.decision === 'HOLD' || item.response.decision === 'DECLINE') {
        const codes = extractReasonCodes(item.response);
        const key = codes[0] ?? 'UNSPECIFIED';
        map.set(key, (map.get(key) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [events]);

  const timeBuckets = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of events) {
      const d = new Date(item.request.ts || item.submittedAt);
      const label = Number.isNaN(d.getTime())
        ? '00:00'
        : `${String(d.getUTCHours()).padStart(2, '0')}:00`;
      map.set(label, (map.get(label) ?? 0) + 1);
    }
    const list = Array.from(map.entries()).map(([label, count]) => ({ label, count }));
    const max = list.reduce((m, x) => Math.max(m, x.count), 0);
    return { list, max };
  }, [events]);

  const peakBucket = useMemo(
    () =>
      timeBuckets.list.reduce(
        (best, cur) => (cur.count > best.count ? cur : best),
        { label: '—', count: 0 },
      ),
    [timeBuckets],
  );

  return (
    <>
      <div className="vc-card p-4">
        <h3 className="text-xs font-semibold text-[#F8F2EE]">Event Type Distribution</h3>
        <div className="mt-3 space-y-2.5">
          {typeRows.length === 0 ? (
            <p className="text-xs text-[#887D8A]">No events observed.</p>
          ) : (
            typeRows.map((row) => (
              <div key={row.type}>
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="truncate text-[#B9AAB5]">{row.type}</span>
                  <span className="text-[#F8F2EE]">{row.pct}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#17151E]">
                  <div
                    className="h-full rounded-full bg-[#55DDE0]"
                    style={{ width: `${Math.max(4, row.pct)}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="vc-card p-4">
        <h3 className="text-xs font-semibold text-[#F8F2EE]">Fraud Decision Breakdown</h3>
        <div className="mt-3 space-y-2">
          {reasonRows.length === 0 ? (
            <p className="text-xs text-[#887D8A]">No HOLD/DECLINE reasons observed.</p>
          ) : (
            reasonRows.map((row) => (
              <div key={row.reason} className="flex items-center justify-between text-xs">
                <span className="truncate pr-2 font-mono text-[11px] text-[#B9AAB5]">
                  {row.reason}
                </span>
                <span className="font-mono font-semibold text-[#FF6B9D]">{row.count}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="vc-card flex flex-col justify-between p-4">
        <h3 className="text-xs font-semibold text-[#F8F2EE]">Transaction Activity by Time</h3>
        <div className="my-2 h-20 w-full">
          {timeBuckets.list.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[#887D8A]">
              No data
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeBuckets.list}>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#211B28',
                    border: '1px solid #3D3446',
                    borderRadius: '6px',
                    fontSize: '11px',
                    color: '#F8F2EE',
                  }}
                />
                <XAxis dataKey="label" hide />
                <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                  {timeBuckets.list.map((b) => (
                    <Cell
                      key={b.label}
                      fill={b.count === timeBuckets.max ? '#FF6B9D' : '#3D3446'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="flex items-center justify-between font-mono text-[11px]">
          <span className="text-[#887D8A]">Peak: {peakBucket.label} UTC</span>
          <span className="text-[#55DDE0]">{peakBucket.count} evts</span>
        </div>
      </div>
    </>
  );
});

EventDistribution.displayName = 'EventDistribution';
