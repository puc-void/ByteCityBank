import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  HeartPulse,
  Landmark,
  LayoutGrid,
  Radar,
  Scale,
  Settings,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import { useSessionEvents } from '@/hooks/useSessionEvents';
import { useSessionStore } from '@/store/sessionStore';
import { getAppEnvironment } from '@/utils/config';

interface NavGroup {
  group: string;
  items: Array<{
    to: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }>;
}

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { observedEvents } = useSessionEvents();
  const activeSessionId = useSessionStore((s) => s.activeSessionId);
  const envLabel = getAppEnvironment();

  const pendingLocalHolds = observedEvents.filter(
    (e) => e.response.decision === 'HOLD' && !e.resolvedByAnalyst,
  ).length;

  const navGroups: NavGroup[] = [
    {
      group: 'OVERVIEW',
      items: [{ to: '/', label: 'COMMAND CENTER', icon: LayoutGrid }],
    },
    {
      group: 'MONITORING',
      items: [
        { to: '/transactions', label: 'TRANSACTION MONITOR', icon: Activity },
        { to: '/events', label: 'EVENT EXPLORER', icon: Radar },
        { to: '/accounts', label: 'ACCOUNT INSPECTOR', icon: Landmark },
      ],
    },
    {
      group: 'OPERATIONS',
      items: [
        { to: '/workbench', label: 'DECISION WORKBENCH', icon: Scale },
        {
          to: '/analyst',
          label: 'ANALYST WORKBENCH',
          icon: UserCheck,
          badge: pendingLocalHolds > 0 ? pendingLocalHolds : undefined,
        },
        { to: '/rules', label: 'RULESET EXPLORER', icon: GitBranch },
      ],
    },
    {
      group: 'SYSTEM',
      items: [
        { to: '/health', label: 'SYSTEM HEALTH', icon: HeartPulse },
        { to: '/settings', label: 'SETTINGS', icon: Settings },
      ],
    },
  ];

  const renderInner = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-[#211B28] text-[#B9AAB5]">
      {/* Brand */}
      <div
        className={`flex h-14 shrink-0 items-center border-b border-[#3D3446]/60 px-4 ${
          collapsed && !isMobile ? 'justify-center px-2' : 'justify-between'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#FF6B9D]/40 bg-[#292330] text-[#FF6B9D]">
            <Shield className="h-4 w-4" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-bold tracking-wider text-[#F8F2EE]">
                NIGHT WATCH
              </div>
              <div className="truncate font-mono text-[9px] tracking-widest text-[#887D8A]">
                BYTE CITY BANK
              </div>
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded p-1 text-[#887D8A] hover:bg-[#302A36] hover:text-[#F8F2EE]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="rounded p-1 text-[#887D8A] transition-colors hover:bg-[#302A36] hover:text-[#F8F2EE]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Grouped Navigation */}
      <nav aria-label="Primary Navigation" className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.group}>
            {(!collapsed || isMobile) && (
              <div className="mb-1.5 px-2.5 font-mono text-[9px] font-semibold uppercase tracking-widest text-[#887D8A]">
                {group.group}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={isMobile ? onCloseMobile : undefined}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={({ isActive }) =>
                      `group flex items-center justify-between rounded-md border-l-2 px-2.5 py-2 font-mono text-[11px] font-medium tracking-wide transition-all duration-150 ${
                        isActive
                          ? 'border-[#FF6B9D] bg-[#302A36] text-[#F8F2EE]'
                          : 'border-transparent text-[#B9AAB5] hover:bg-[#292330] hover:text-[#F8F2EE]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Icon
                            className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                              isActive
                                ? 'text-[#FF6B9D]'
                                : 'text-[#887D8A] group-hover:text-[#B9AAB5]'
                            }`}
                          />
                          {(!collapsed || isMobile) && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </div>
                        {(!collapsed || isMobile) && item.badge ? (
                          <span className="ml-2 rounded bg-[#F3B85D]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#F3B85D]">
                            {item.badge}
                          </span>
                        ) : null}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Environment Indicator */}
      <div className="shrink-0 space-y-2 border-t border-[#3D3446]/60 p-3">
        {!isMobile && collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="flex w-full items-center justify-center rounded-md border border-[#3D3446] bg-[#292330] py-1.5 text-[#B9AAB5] hover:text-[#F8F2EE]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        <div className="flex items-center justify-between rounded-lg border border-[#3D3446]/80 bg-[#17151E] px-3 py-2 font-mono text-[10px]">
          {(!collapsed || isMobile) ? (
            <div className="min-w-0">
              <div className="truncate text-[#887D8A]">ENV: {envLabel}</div>
              <div className="truncate text-[#55DDE0]">{activeSessionId}</div>
            </div>
          ) : (
            <span className="mx-auto text-[#55DDE0]">ENV</span>
          )}
          {(!collapsed || isMobile) && (
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#55DDE0]" />
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        data-gsap="sidebar"
        className={`hidden shrink-0 border-r border-[#3D3446]/60 transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[68px]' : 'w-[256px]'
        }`}
      >
        {renderInner(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/75" onClick={onCloseMobile} aria-hidden="true" />
          <aside className="relative z-10 w-[256px] max-w-[82vw] border-r border-[#3D3446] shadow-2xl">
            {renderInner(true)}
          </aside>
        </div>
      )}
    </>
  );
};
