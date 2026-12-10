import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
}) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#3D3446] bg-[#292330]/70 px-6 py-12 text-center">
    <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#3D3446] bg-[#302A36] text-[#887D8A]">
      <Icon className="h-5 w-5" />
    </div>
    <h3 className="mt-3 text-sm font-semibold text-[#F8F2EE]">{title}</h3>
    <p className="mt-1 max-w-md text-xs leading-relaxed text-[#B9AAB5]">{description}</p>
    {action ? <div className="mt-4">{action}</div> : null}
  </div>
);
