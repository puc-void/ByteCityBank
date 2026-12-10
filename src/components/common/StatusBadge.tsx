import React from 'react';
import { sanitizeText } from '@/utils/formatCurrency';

export type BadgeVariant =
  | 'APPROVE'
  | 'HOLD'
  | 'DECLINE'
  | 'ACK'
  | 'FREEZE'
  | 'INFO'
  | 'DEMO'
  | 'LIVE'
  | 'PINK'
  | 'MUTED';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  APPROVE: 'border-[#43C99A]/35 bg-[#43C99A]/12 text-[#43C99A]',
  HOLD: 'border-[#F3B85D]/35 bg-[#F3B85D]/12 text-[#F3B85D]',
  DECLINE: 'border-[#EF6475]/35 bg-[#EF6475]/12 text-[#EF6475]',
  ACK: 'border-[#55DDE0]/35 bg-[#55DDE0]/12 text-[#55DDE0]',
  FREEZE: 'border-[#9B83CF]/40 bg-[#9B83CF]/15 text-[#9B83CF]',
  INFO: 'border-[#55DDE0]/35 bg-[#55DDE0]/12 text-[#55DDE0]',
  DEMO: 'border-[#FF9B71]/40 bg-[#FF9B71]/15 text-[#FF9B71]',
  LIVE: 'border-[#43C99A]/35 bg-[#43C99A]/12 text-[#43C99A]',
  PINK: 'border-[#FF6B9D]/40 bg-[#FF6B9D]/15 text-[#FF6B9D]',
  MUTED: 'border-[#3D3446] bg-[#302A36] text-[#B9AAB5]',
};

interface StatusBadgeProps {
  label: string;
  variant?: BadgeVariant;
  dot?: boolean;
  size?: 'xs' | 'sm';
}

export function resolveDecisionVariant(decision: string): BadgeVariant {
  const upper = sanitizeText(decision, '').toUpperCase();
  if (upper === 'APPROVE') return 'APPROVE';
  if (upper === 'HOLD' || upper === 'PENDING REVIEW') return 'HOLD';
  if (upper === 'DECLINE' || upper === 'FRAUD') return 'DECLINE';
  if (upper === 'ACK' || upper === 'REVIEWED' || upper === 'ACTIVE' || upper === 'UNFROZEN') return 'ACK';
  if (upper.includes('FREEZE') || upper === 'FROZEN') return 'FREEZE';
  return 'MUTED';
}

export const StatusBadge: React.FC<StatusBadgeProps> = React.memo(
  ({ label, variant, dot = false, size = 'xs' }) => {
    const resolved = variant ?? resolveDecisionVariant(label);
    const sizeCls = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[10px]';

    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded border font-mono font-semibold tracking-wider ${sizeCls} ${VARIANT_CLASSES[resolved]}`}
      >
        {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
        {sanitizeText(label)}
      </span>
    );
  },
);

StatusBadge.displayName = 'StatusBadge';
