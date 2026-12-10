import React from 'react';

export type ButtonVariant = 'pink' | 'cyan' | 'neutral' | 'danger' | 'ghost';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'xs' | 'sm' | 'md';
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  pink: 'bg-[#F45B91] text-[#17151E] border border-[#FF6B9D] hover:bg-[#FF6B9D] font-semibold',
  cyan: 'bg-[#55DDE0] text-[#17151E] border border-[#55DDE0] hover:bg-[#6ee7ea] font-semibold',
  neutral: 'bg-[#302A36] text-[#F8F2EE] border border-[#443B4E] hover:border-[#FF6B9D]/50',
  danger: 'bg-[#B91C1C]/85 text-[#F8F2EE] border border-[#EF6475]/60 hover:bg-[#EF6475] hover:text-[#17151E] font-semibold',
  ghost: 'bg-transparent text-[#B9AAB5] border border-transparent hover:bg-[#302A36] hover:text-[#F8F2EE]',
};

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'px-2.5 py-1 text-[11px] rounded-md',
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2 text-xs rounded-lg',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'neutral',
  size = 'sm',
  className = '',
  children,
  type = 'button',
  ...rest
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center gap-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`}
    {...rest}
  >
    {children}
  </button>
);
