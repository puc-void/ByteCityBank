import React from 'react';
import { useLocation } from 'react-router-dom';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'COMMAND CENTER',
  '/transactions': 'TRANSACTION MONITOR',
  '/events': 'EVENT EXPLORER',
  '/accounts': 'ACCOUNT INSPECTOR',
  '/workbench': 'DECISION WORKBENCH',
  '/analyst': 'ANALYST WORKBENCH',
  '/rules': 'RULESET EXPLORER',
  '/health': 'SYSTEM HEALTH',
  '/settings': 'SETTINGS',
};

export const Breadcrumbs: React.FC = () => {
  const { pathname } = useLocation();
  const current = ROUTE_TITLES[pathname] ?? 'COMMAND CENTER';

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-mono text-xs">
      <span className="font-semibold tracking-wide text-[#F8F2EE]">BYTE CITY BANK</span>
      <span className="text-[#887D8A]">/</span>
      <span className="font-semibold tracking-wide text-[#FF6B9D]">{current}</span>
    </nav>
  );
};
