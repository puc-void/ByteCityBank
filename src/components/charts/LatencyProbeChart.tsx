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
import type { HealthProbeMeasurement } from '@/types/api';

interface LatencyProbeChartProps {
  probes: HealthProbeMeasurement[];
}

export const LatencyProbeChart: React.FC<LatencyProbeChartProps> = React.memo(({ probes }) => {
  const chartData = useMemo(() => {
    return probes.slice(-20).map((p, idx) => ({
      idx: `#${idx + 1}`,
      time: new Date(p.checkedAt).toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }),
      latency: p.available ? p.latencyMs ?? 0 : 0,
      failure: p.available ? 0 : 1,
    }));
  }, [probes]);

  const measuredLatencies = probes
    .filter((p) => p.available && typeof p.latencyMs === 'number')
    .map((p) => p.latencyMs as number);

  const avgLatency =
    measuredLatencies.length > 0
      ? (measuredLatencies.reduce((a, b) => a + b, 0) / measuredLatencies.length).toFixed(1)
      : null;

  return (
    <div className="vc-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#F8F2EE]">
            Observed Response Latency & Probe History
          </h2>
          <p className="mt-0.5 text-[11px] text-[#887D8A]">
            Actual GET /health round-trip measurements ({chartData.length} observed checks)
          </p>
        </div>

        <div className="flex items-center gap-4 font-mono text-[11px] text-[#B9AAB5]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-[#55DDE0]" />
            Latency (ms)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-[#FF6B9D]" />
            Failed Probes
          </span>
        </div>
      </div>

      <div className="mt-4 h-52 w-full">
        {chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-[#887D8A]">
            Waiting for initial GET /health measurement...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="vcHealthCyan" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#55DDE0" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#55DDE0" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="vcHealthPink" x1="0" y1="0" x2="0" y2="1">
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
                dataKey="time"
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
                dataKey="latency"
                name="Latency (ms)"
                stroke="#55DDE0"
                strokeWidth={2}
                fill="url(#vcHealthCyan)"
              />
              <Area
                type="monotone"
                dataKey="failure"
                name="Probe Failure"
                stroke="#FF6B9D"
                strokeWidth={2}
                fill="url(#vcHealthPink)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-[#887D8A]">
        <span>Average observed latency: {avgLatency ? `${avgLatency}ms` : '—'}</span>
        <span>Checks recorded: {probes.length}</span>
      </div>
    </div>
  );
});

LatencyProbeChart.displayName = 'LatencyProbeChart';
