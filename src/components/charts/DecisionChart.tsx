import React, { useMemo } from 'react';
import type { ObservedEventRecord } from '@/types/decisions';

interface DecisionChartProps {
  events: ObservedEventRecord[];
}

export const DecisionChart: React.FC<DecisionChartProps> = React.memo(({ events }) => {
  const total = events.length;

  const rows = useMemo(() => {
    let approve = 0;
    let hold = 0;
    let decline = 0;
    let ack = 0;

    for (const item of events) {
      if (item.response.decision === 'APPROVE') approve += 1;
      else if (item.response.decision === 'HOLD') hold += 1;
      else if (item.response.decision === 'DECLINE') decline += 1;
      else if (item.response.decision === 'ACK') ack += 1;
    }

    const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0);

    return [
      { key: 'APPROVE', count: approve, pct: pct(approve), color: '#43C99A' },
      { key: 'HOLD', count: hold, pct: pct(hold), color: '#F3B85D' },
      { key: 'DECLINE', count: decline, pct: pct(decline), color: '#EF6475' },
      { key: 'ACK', count: ack, pct: pct(ack), color: '#55DDE0' },
    ];
  }, [events, total]);

  const flaggedCount = (rows[1]?.count ?? 0) + (rows[2]?.count ?? 0);

  return (
    <div className="vc-card flex flex-col justify-between p-5">
      <div>
        <h2 className="text-sm font-semibold text-[#F8F2EE]">Decision Distribution</h2>
        <p className="mt-0.5 text-[11px] text-[#887D8A]">
          Observed automated & analyst-reviewed outcomes
        </p>

        <div className="mt-5 space-y-4">
          {rows.map((row) => (
            <div key={row.key}>
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="font-semibold text-[#B9AAB5]">{row.key}</span>
                <span style={{ color: row.color }}>
                  {row.pct.toFixed(2)}% ({row.count.toLocaleString()})
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#17151E]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${total > 0 && row.count > 0 ? Math.max(3, row.pct) : 0}%`,
                    backgroundColor: row.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[#3D3446]/60 pt-4">
        <div>
          <div className="text-[11px] text-[#887D8A]">Flagged (Hold + Decline)</div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-[#FF6B9D]">
            {flaggedCount.toLocaleString()} events
          </div>
        </div>
        <span className="rounded border border-[#43C99A]/40 bg-[#43C99A]/12 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#43C99A]">
          {total > 0 ? 'OBSERVED' : 'STANDBY'}
        </span>
      </div>
    </div>
  );
});

DecisionChart.displayName = 'DecisionChart';
