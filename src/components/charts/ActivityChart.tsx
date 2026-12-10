import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ObservedEventRecord } from '@/types/decisions';

interface ActivityChartProps {
  events: ObservedEventRecord[];
}

export const ActivityChart: React.FC<ActivityChartProps> = React.memo(({ events }) => {
  const timeline = useMemo(() => {
    const sorted = [...events].sort(
      (a, b) =>
        new Date(a.request.ts || a.submittedAt).getTime() -
        new Date(b.request.ts || b.submittedAt).getTime(),
    );

    const map = new Map<string, { slot: string; total: number; flagged: number }>();
    for (const item of sorted) {
      const date = new Date(item.request.ts || item.submittedAt);
      const slot = Number.isNaN(date.getTime())
        ? '00:00'
        : `${String(date.getUTCHours()).padStart(2, '0')}:${String(
            Math.floor(date.getUTCMinutes() / 15) * 15,
          ).padStart(2, '0')}`;
      const existing = map.get(slot) ?? { slot, total: 0, flagged: 0 };
      existing.total += 1;
      if (item.response.decision === 'HOLD' || item.response.decision === 'DECLINE') {
        existing.flagged += 1;
      }
      map.set(slot, existing);
    }
    return Array.from(map.values());
  }, [events]);

  return (
    <div className="vc-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#F8F2EE]">Transaction Activity Timeline</h2>
          <p className="mt-0.5 text-[11px] text-[#887D8A]">
            Observed event volume vs. flagged HOLD/DECLINE outcomes
          </p>
        </div>
        <div className="flex items-center gap-4 font-mono text-[11px] text-[#B9AAB5]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-[#55DDE0]" />
            Total Volume
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-[#FF6B9D]" />
            Flagged Anomalies
          </span>
        </div>
      </div>

      <div className="mt-4 h-56 w-full">
        {timeline.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-[#887D8A]">
            No timeline activity observed yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timeline} margin={{ top: 10, right: 12, left: -24, bottom: 0 }}>
              <defs>
                <linearGradient id="vcCyanGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#55DDE0" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#55DDE0" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="vcPinkGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF6B9D" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#FF6B9D" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#3D3446"
                strokeOpacity={0.45}
                vertical={false}
              />
              <XAxis
                dataKey="slot"
                tick={{ fill: '#887D8A', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#887D8A', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#211B28',
                  border: '1px solid #3D3446',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#F8F2EE',
                }}
              />
              <Area
                type="monotone"
                dataKey="total"
                name="Total Volume"
                stroke="#55DDE0"
                strokeWidth={2}
                fill="url(#vcCyanGrad)"
              />
              <Area
                type="monotone"
                dataKey="flagged"
                name="Flagged Anomalies"
                stroke="#FF6B9D"
                strokeWidth={2}
                fill="url(#vcPinkGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
});

ActivityChart.displayName = 'ActivityChart';
