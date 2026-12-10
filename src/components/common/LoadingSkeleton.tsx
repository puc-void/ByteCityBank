import React from 'react';

export const LoadingSkeleton: React.FC = () => (
  <div className="space-y-4">
    <div className="h-10 w-64 animate-pulse rounded-lg bg-[#292330]" />
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="h-24 animate-pulse rounded-lg border border-[#3D3446]/50 bg-[#292330]" />
      <div className="h-24 animate-pulse rounded-lg border border-[#3D3446]/50 bg-[#292330]" />
      <div className="h-24 animate-pulse rounded-lg border border-[#3D3446]/50 bg-[#292330]" />
      <div className="h-24 animate-pulse rounded-lg border border-[#3D3446]/50 bg-[#292330]" />
    </div>
    <div className="h-72 animate-pulse rounded-lg border border-[#3D3446]/50 bg-[#292330]" />
  </div>
);
