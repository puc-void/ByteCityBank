import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: string;
  subLabel?: string;
  subAccentClass?: string;
  icon?: LucideIcon;
  iconColorClass?: string;
  dotColorClass?: string;
  monoValue?: boolean;
}

export const MetricCard: React.FC<MetricCardProps> = React.memo(
  ({
    label,
    value,
    subLabel,
    subAccentClass = 'text-[#887D8A]',
    icon: Icon,
    iconColorClass = 'text-[#55DDE0]',
    dotColorClass,
    monoValue = false,
  }) => (
    <div
      data-gsap="kpi-card"
      className="vc-card flex flex-col justify-between p-4 transition-colors hover:border-[#FF6B9D]/35"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#B9AAB5]">{label}</span>
        {dotColorClass ? (
          <span className={`h-2 w-2 rounded-full ${dotColorClass}`} />
        ) : Icon ? (
          <Icon className={`h-4 w-4 shrink-0 ${iconColorClass}`} />
        ) : null}
      </div>

      <div className="mt-3">
        <div
          className={`truncate font-semibold text-[#F8F2EE] ${
            monoValue ? 'font-mono text-lg' : 'font-display text-2xl tracking-tight'
          }`}
          title={value}
        >
          {value}
        </div>
        {subLabel && (
          <div className={`mt-1 font-mono text-[11px] ${subAccentClass}`}>{subLabel}</div>
        )}
      </div>
    </div>
  ),
);

MetricCard.displayName = 'MetricCard';
