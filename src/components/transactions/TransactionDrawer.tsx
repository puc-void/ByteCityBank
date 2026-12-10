import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, Code2, Landmark, Scale, X } from 'lucide-react';
import { animateDrawerClose, animateDrawerOpen } from '@/animations/drawerAnimations';
import { useGSAP } from '@/animations/gsapConfig';
import { Button } from '@/components/common/Button';
import { JsonViewer } from '@/components/common/JsonViewer';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useSessionStore } from '@/store/sessionStore';
import type { ObservedEventRecord } from '@/types/decisions';
import {
  extractActions,
  extractBalanceAfter,
  extractMatchedRules,
  extractReasonCodes,
  formatCurrency,
  sanitizeText,
} from '@/utils/formatCurrency';
import { formatDateTimeUtc } from '@/utils/formatDate';

interface TransactionDrawerProps {
  entry: ObservedEventRecord | null;
  onClose: () => void;
}

export const TransactionDrawer: React.FC<TransactionDrawerProps> = ({ entry, onClose }) => {
  const navigate = useNavigate();
  const settings = useSessionStore((s) => s.settings);
  const drawerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const [showRawEvent, setShowRawEvent] = useState(false);
  const [showRawResponse, setShowRawResponse] = useState(false);

  useGSAP(
    () => {
      if (entry && drawerRef.current) {
        animateDrawerOpen(drawerRef.current, overlayRef.current, {
          reducedMotion: settings.reducedMotion,
          animationsEnabled: settings.animationsEnabled,
        });
      }
    },
    { dependencies: [entry?.id] },
  );

  if (!entry) return null;

  const handleAnimatedClose = () => {
    if (!drawerRef.current) {
      onClose();
      return;
    }
    animateDrawerClose(drawerRef.current, overlayRef.current, onClose, {
      reducedMotion: settings.reducedMotion,
      animationsEnabled: settings.animationsEnabled,
    });
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ request: entry.request, response: entry.response }, null, 2)],
      { type: 'application/json' },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sanitizeText(entry.request.transaction_id, `seq-${entry.request.seq}`)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const currency = sanitizeText(entry.request.currency, 'USD');
  const balanceAfter = extractBalanceAfter(entry.response);
  const matchedRules = extractMatchedRules(entry.response);
  const reasonCodes = extractReasonCodes(entry.response);
  const actions = extractActions(entry.response);
  const txnTitle = sanitizeText(
    entry.request.transaction_id,
    `SEQ-${String(entry.request.seq).padStart(6, '0')}`,
  );

  return (
    <>
      <div
        ref={overlayRef}
        onClick={handleAnimatedClose}
        aria-hidden="true"
        className="fixed inset-0 z-40 bg-black/75 lg:hidden"
      />

      <aside
        ref={drawerRef}
        aria-label="Selected Transaction Overview"
        className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#211B28] lg:static lg:z-auto lg:rounded-xl lg:border lg:border-[#3D3446]"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#3D3446]/80 bg-[#292330] px-5 py-4">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#55DDE0]">
              SELECTED TRANSACTION
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="font-display text-base font-bold text-[#F8F2EE]">{txnTitle}</span>
              <StatusBadge label={entry.response.decision} />
              <StatusBadge
                label={entry.source === 'BACKEND_LIVE' ? 'LIVE' : 'DEMO DATA'}
                variant={entry.source === 'BACKEND_LIVE' ? 'LIVE' : 'DEMO'}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleAnimatedClose}
            aria-label="Close transaction drawer"
            className="rounded-lg border border-[#3D3446] bg-[#302A36] p-1.5 text-[#B9AAB5] hover:text-[#F8F2EE]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Amount & Balance Highlight */}
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#3D3446]/80 bg-[#17151E] p-4 sm:grid-cols-2">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#887D8A]">
                TRANSACTION AMOUNT
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[#F8F2EE]">
                {formatCurrency(entry.request.amount, currency)}
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#887D8A]">
                BALANCE AFTER
              </div>
              <div className="mt-1 font-mono text-lg font-semibold text-[#55DDE0]">
                {balanceAfter !== null ? formatCurrency(balanceAfter, currency) : 'Not returned'}
              </div>
            </div>
          </div>

          {/* Customer & Account Card */}
          <div className="rounded-lg border border-[#3D3446]/70 bg-[#292330] p-4">
            <div className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#887D8A]">
              CUSTOMER & ACCOUNT
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-[10px] text-[#887D8A]">Customer ID</div>
                <div className="mt-0.5 font-mono text-[#F8F2EE]">
                  {sanitizeText(entry.request.customer_id)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#887D8A]">Account ID</div>
                <div className="mt-0.5 font-mono text-[#55DDE0]">
                  {sanitizeText(entry.request.account_id)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#887D8A]">Event Type</div>
                <div className="mt-0.5 font-mono text-[#55DDE0]">
                  {sanitizeText(entry.request.type)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#887D8A]">Sequence / Session</div>
                <div className="mt-0.5 truncate font-mono text-[#F8F2EE]">
                  #{entry.request.seq} · {sanitizeText(entry.request.session_id)}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-[10px] text-[#887D8A]">Event Timestamp</div>
                <div className="mt-0.5 font-mono text-[11px] text-[#B9AAB5]">
                  {formatDateTimeUtc(entry.request.ts)}
                </div>
              </div>
            </div>
          </div>

          {/* Matched Rules, Reason Codes, Actions */}
          <div className="space-y-3 rounded-lg border border-[#3D3446]/70 bg-[#292330] p-4">
            <div>
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#887D8A]">
                Matched Rules
              </div>
              <div className="space-y-1.5">
                {matchedRules.length > 0 ? (
                  matchedRules.map((rule) => (
                    <div
                      key={rule}
                      className="rounded border border-[#3D3446] bg-[#17151E] px-2.5 py-1.5 font-mono text-[11px] text-[#FF6B9D]"
                    >
                      {rule}
                    </div>
                  ))
                ) : (
                  <span className="text-xs text-[#887D8A]">None matched</span>
                )}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#887D8A]">
                Reason Codes
              </div>
              <div className="flex flex-wrap gap-1.5">
                {reasonCodes.length > 0 ? (
                  reasonCodes.map((code) => (
                    <StatusBadge key={code} label={code} variant="HOLD" />
                  ))
                ) : (
                  <span className="text-xs text-[#887D8A]">None</span>
                )}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#887D8A]">
                Actions
              </div>
              <div className="flex flex-wrap gap-1.5">
                {actions.length > 0 ? (
                  actions.map((act) => (
                    <StatusBadge
                      key={act}
                      label={act}
                      variant={act.toUpperCase().includes('FREEZE') ? 'FREEZE' : 'MUTED'}
                    />
                  ))
                ) : (
                  <span className="text-xs text-[#887D8A]">No actions triggered</span>
                )}
              </div>
            </div>
          </div>

          {/* Explanation */}
          <div className="rounded-lg border border-[#3D3446]/70 bg-[#292330] p-4">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#887D8A]">
              Explanation
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#B9AAB5]">
              {sanitizeText(
                entry.response.explanation,
                'No explanation field provided by the backend engine.',
              )}
            </p>
          </div>

          {/* Quick Actions */}
          <div className="space-y-2">
            <Button
              variant="pink"
              size="md"
              className="w-full"
              onClick={() => navigate(`/workbench?type=${entry.request.type}`)}
            >
              <Scale className="h-3.5 w-3.5" />
              Open in Decision Workbench
            </Button>

            <div className="grid grid-cols-2 gap-2">
              <Button variant="neutral" size="sm" onClick={() => navigate('/accounts')}>
                <Landmark className="h-3.5 w-3.5 text-[#55DDE0]" />
                View Account
              </Button>
              <Button variant="neutral" size="sm" onClick={handleExportJson}>
                <Code2 className="h-3.5 w-3.5 text-[#FF6B9D]" />
                Export JSON
              </Button>
            </div>
          </div>

          {/* Raw JSON Accordions */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowRawEvent((v) => !v)}
              className="flex w-full items-center justify-between rounded-lg border border-[#3D3446] bg-[#292330] px-4 py-2 text-xs font-medium text-[#F8F2EE] hover:border-[#FF6B9D]/50"
            >
              <span>Raw JSON Event</span>
              {showRawEvent ? (
                <ChevronDown className="h-4 w-4 text-[#B9AAB5]" />
              ) : (
                <ChevronRight className="h-4 w-4 text-[#B9AAB5]" />
              )}
            </button>
            {showRawEvent && <JsonViewer data={entry.request} maxHeightClass="max-h-56" />}

            <button
              type="button"
              onClick={() => setShowRawResponse((v) => !v)}
              className="flex w-full items-center justify-between rounded-lg border border-[#3D3446] bg-[#292330] px-4 py-2 text-xs font-medium text-[#F8F2EE] hover:border-[#FF6B9D]/50"
            >
              <span>Raw JSON Response</span>
              {showRawResponse ? (
                <ChevronDown className="h-4 w-4 text-[#B9AAB5]" />
              ) : (
                <ChevronRight className="h-4 w-4 text-[#B9AAB5]" />
              )}
            </button>
            {showRawResponse && <JsonViewer data={entry.response} maxHeightClass="max-h-56" />}
          </div>
        </div>
      </aside>
    </>
  );
};
