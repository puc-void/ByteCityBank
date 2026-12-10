import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Menu, Shield } from 'lucide-react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { useBackendHealth } from '@/hooks/useBackendHealth';
import { useSessionEvents } from '@/hooks/useSessionEvents';
import { useSessionStore } from '@/store/sessionStore';
import { sanitizeText } from '@/utils/formatCurrency';
import { formatShortTimeUtc } from '@/utils/formatDate';

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const settings = useSessionStore((s) => s.settings);
  const { currentProbe, effectiveBaseUrl } = useBackendHealth();
  const { allVisibleEvents, showDemoData, setShowDemoData } = useSessionEvents();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const backendOnline = Boolean(currentProbe?.available);

  const recentAlerts = useMemo(
    () =>
      allVisibleEvents
        .filter((e) => e.response.decision === 'HOLD' || e.response.decision === 'DECLINE')
        .slice(0, 5),
    [allVisibleEvents],
  );

  const initials = useMemo(() => {
    const parts = sanitizeText(settings.operatorName, 'MV').split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }, [settings.operatorName]);

  return (
    <header
      data-gsap="topbar"
      className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-[#3D3446]/60 bg-[#17151E]/95 px-4 backdrop-blur sm:px-6"
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-md border border-[#3D3446] bg-[#292330] p-1.5 text-[#F8F2EE] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center lg:hidden">
          <Shield className="h-4 w-4 text-[#FF6B9D]" />
        </div>

        <Breadcrumbs />

        <button
          type="button"
          onClick={() => setShowDemoData(!showDemoData)}
          title="Toggle synthetic DEMO DATA visibility"
          className={`hidden items-center rounded border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider transition sm:inline-flex ${
            showDemoData
              ? 'border-[#FF9B71]/40 bg-[#FF9B71]/15 text-[#FF9B71]'
              : 'border-[#3D3446] bg-[#292330] text-[#887D8A] hover:text-[#F8F2EE]'
          }`}
        >
          {showDemoData ? 'DEMO DATA' : 'LIVE ONLY'}
        </button>
      </div>

      <div className="flex items-center gap-2.5">
        <Link
          to="/health"
          title={
            effectiveBaseUrl
              ? `Backend URL: ${effectiveBaseUrl}`
              : 'No VITE_API_BASE_URL configured'
          }
          className={`hidden items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition md:inline-flex ${
            backendOnline
              ? 'border-[#55DDE0]/40 bg-[#292330] text-[#55DDE0]'
              : 'border-[#EF6475]/40 bg-[#292330] text-[#EF6475]'
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          <span>Backend: {backendOnline ? 'Connected' : 'Offline'}</span>
        </Link>

        {/* Notification Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            aria-label="Recent risk notifications"
            className="relative rounded-lg border border-[#3D3446]/80 bg-[#292330] p-1.5 text-[#B9AAB5] transition hover:border-[#FF6B9D]/50 hover:text-[#F8F2EE]"
          >
            <Bell className="h-4 w-4" />
            {recentAlerts.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF6B9D] px-1 font-mono text-[9px] font-bold text-[#17151E]">
                {recentAlerts.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-[#3D3446] bg-[#292330] p-3 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#3D3446]/60 pb-2">
                <span className="text-xs font-semibold text-[#F8F2EE]">
                  HOLD & DECLINE Alerts
                </span>
                <span className="font-mono text-[10px] text-[#887D8A]">
                  {showDemoData ? 'Includes Demo' : 'Session Only'}
                </span>
              </div>
              <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                {recentAlerts.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#887D8A]">
                    No HOLD or DECLINE events observed.
                  </p>
                ) : (
                  recentAlerts.map((item) => (
                    <Link
                      key={item.id}
                      to="/transactions"
                      onClick={() => setNotifOpen(false)}
                      className="block rounded-lg border border-[#3D3446]/70 bg-[#17151E] p-2.5 transition hover:border-[#FF6B9D]/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#F8F2EE]">
                          {sanitizeText(item.request.transaction_id, `SEQ-${item.request.seq}`)}
                        </span>
                        <StatusBadge label={item.response.decision} />
                      </div>
                      <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[#887D8A]">
                        <span>{sanitizeText(item.request.customer_id)}</span>
                        <span>{formatShortTimeUtc(item.request.ts)}</span>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Operator Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 rounded-lg border border-[#3D3446]/80 bg-[#292330] px-2.5 py-1 text-left transition hover:border-[#FF6B9D]/50"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#FF6B9D]/40 bg-[#302A36] font-mono text-[10px] font-bold text-[#FF6B9D]">
              {initials}
            </div>
            <div className="hidden sm:block">
              <div className="text-[11px] font-semibold leading-tight text-[#F8F2EE]">
                {sanitizeText(settings.operatorName)}
              </div>
              <div className="font-mono text-[9px] uppercase tracking-wider text-[#887D8A]">
                {sanitizeText(settings.operatorRole)}
              </div>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#3D3446] bg-[#292330] p-3.5 shadow-2xl">
              <div className="inline-block rounded border border-[#FF6B9D]/40 bg-[#FF6B9D]/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#FF6B9D]">
                Demo Operator Profile
              </div>
              <div className="mt-2 text-xs font-semibold text-[#F8F2EE]">
                {sanitizeText(settings.operatorName)}
              </div>
              <div className="text-[11px] text-[#B9AAB5]">
                {sanitizeText(settings.operatorRole)} · Byte City Bank
              </div>
              <p className="mt-2 border-t border-[#3D3446]/60 pt-2 text-[11px] leading-relaxed text-[#887D8A]">
                Demonstration operator only. Adjust endpoint or display preferences in Settings.
              </p>
              <Link
                to="/settings"
                onClick={() => setProfileOpen(false)}
                className="mt-2.5 block rounded-lg border border-[#3D3446] bg-[#302A36] px-3 py-1.5 text-center text-xs font-medium text-[#F8F2EE] hover:border-[#FF6B9D]/60"
              >
                Open Settings
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
