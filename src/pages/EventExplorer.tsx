import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Landmark, RotateCcw, Scale } from 'lucide-react';
import { useGSAP } from '@/animations/gsapConfig';
import { animateTimelineSequence } from '@/animations/timelineAnimations';
import { Button } from '@/components/common/Button';
import { JsonViewer } from '@/components/common/JsonViewer';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { usePageEntryAnimation } from '@/hooks/useGSAPAnimations';
import { useSessionEvents } from '@/hooks/useSessionEvents';
import { useSessionStore } from '@/store/sessionStore';
import type { ObservedEventRecord } from '@/types/decisions';
import { EVENT_TYPES } from '@/types/events';
import { extractMatchedRules, formatSeqId, sanitizeText } from '@/utils/formatCurrency';
import { formatDateTimeUtc } from '@/utils/formatDate';

const EventExplorer: React.FC = () => {
  const navigate = useNavigate();
  const settings = useSessionStore((s) => s.settings);
  const { allVisibleEvents, showDemoData } = useSessionEvents();
  const pageRef = usePageEntryAnimation();
  const timelineRef = useRef<HTMLDivElement>(null);

  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [windowFilter, setWindowFilter] = useState<'ALL' | '24H' | '1H'>('ALL');
  const [decisionFilter, setDecisionFilter] = useState<string>('ALL');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const chronologicalEvents = useMemo(() => {
    const now = Date.now();
    const q = customerSearch.trim().toLowerCase();

    return [...allVisibleEvents]
      .filter((entry) => {
        if (selectedType !== 'ALL' && entry.request.type !== selectedType) return false;
        if (decisionFilter !== 'ALL' && entry.response.decision !== decisionFilter) return false;
        if (q && !String(entry.request.customer_id ?? '').toLowerCase().includes(q)) {
          return false;
        }
        if (windowFilter !== 'ALL') {
          const tsMs = new Date(entry.request.ts || entry.submittedAt).getTime();
          const cutoff = windowFilter === '1H' ? 3600000 : 86400000;
          if (!Number.isNaN(tsMs) && now - tsMs > cutoff) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.request.ts || b.submittedAt).getTime() -
            new Date(a.request.ts || a.submittedAt).getTime() ||
          (Number(b.request.seq) || 0) - (Number(a.request.seq) || 0),
      );
  }, [allVisibleEvents, customerSearch, selectedType, windowFilter, decisionFilter]);

  const activeEvent: ObservedEventRecord | null = useMemo(
    () =>
      chronologicalEvents.find((e) => e.id === selectedEventId) ??
      chronologicalEvents[0] ??
      null,
    [chronologicalEvents, selectedEventId],
  );

  useGSAP(
    () => {
      if (timelineRef.current && chronologicalEvents.length > 0) {
        animateTimelineSequence(timelineRef.current, {
          reducedMotion: settings.reducedMotion,
          animationsEnabled: settings.animationsEnabled,
        });
      }
    },
    {
      scope: timelineRef,
      dependencies: [selectedType, windowFilter, decisionFilter, customerSearch],
    },
  );

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(chronologicalEvents, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nightwatch-events-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setCustomerSearch('');
    setSelectedType('ALL');
    setWindowFilter('ALL');
    setDecisionFilter('ALL');
  };

  return (
    <div ref={pageRef} className="space-y-4">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8F2EE]">
              Chronological Event Explorer
            </h1>
            {showDemoData && <StatusBadge label="DEMO DATA" variant="DEMO" />}
          </div>
          <p className="mt-1 text-xs text-[#B9AAB5]">
            Trace customer sessions, authentication signals, and automated rule evaluations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-[#887D8A]">
            SHOWING {chronologicalEvents.length} OF {allVisibleEvents.length} EVENTS
          </span>
          <Button variant="neutral" size="sm" onClick={handleExportJson}>
            <Download className="h-3.5 w-3.5 text-[#55DDE0]" />
            Export JSON
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="vc-card space-y-3 p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <SearchInput
            value={customerSearch}
            onChange={setCustomerSearch}
            placeholder="Search customer_id (e.g. CUST-40192)"
            className="lg:col-span-2"
          />

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            aria-label="Filter by event type"
            className="rounded-lg border border-[#3D3446] bg-[#17151E] px-3 py-2 text-xs text-[#F8F2EE] focus:border-[#FF6B9D] focus:outline-none"
          >
            <option value="ALL">Event Type: All Events</option>
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={windowFilter}
            onChange={(e) => setWindowFilter(e.target.value as 'ALL' | '24H' | '1H')}
            aria-label="Sequence window"
            className="rounded-lg border border-[#3D3446] bg-[#17151E] px-3 py-2 text-xs text-[#F8F2EE] focus:border-[#FF6B9D] focus:outline-none"
          >
            <option value="ALL">Window: All Observed</option>
            <option value="24H">Time Range: Last 24 Hours</option>
            <option value="1H">Time Range: Last 1 Hour</option>
          </select>

          <div className="flex gap-2">
            <select
              value={decisionFilter}
              onChange={(e) => setDecisionFilter(e.target.value)}
              aria-label="Filter by decision"
              className="flex-1 rounded-lg border border-[#3D3446] bg-[#17151E] px-3 py-2 text-xs text-[#F8F2EE] focus:border-[#FF6B9D] focus:outline-none"
            >
              <option value="ALL">Decision: All</option>
              <option value="APPROVE">APPROVE</option>
              <option value="HOLD">HOLD</option>
              <option value="DECLINE">DECLINE</option>
              <option value="ACK">ACK</option>
            </select>
            <Button variant="neutral" size="sm" onClick={resetFilters} title="Reset Filters">
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* 15 Official Event Type Pills */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedType('ALL')}
            className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
              selectedType === 'ALL'
                ? 'border-[#FF6B9D] bg-[#FF6B9D]/15 text-[#FF6B9D]'
                : 'border-[#3D3446] bg-[#17151E] text-[#B9AAB5] hover:text-[#F8F2EE]'
            }`}
          >
            ALL
          </button>
          {EVENT_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedType(type)}
              className={`rounded border px-2 py-0.5 font-mono text-[10px] transition ${
                selectedType === type
                  ? 'border-[#FF6B9D] bg-[#FF6B9D]/15 text-[#FF6B9D]'
                  : 'border-[#3D3446] bg-[#17151E] text-[#B9AAB5] hover:text-[#F8F2EE]'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Left Timeline + Right Event Detail */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Timeline */}
        <div className="vc-card p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between border-b border-[#3D3446]/60 pb-3">
            <h2 className="text-sm font-semibold text-[#F8F2EE]">
              Event Timeline{' '}
              {customerSearch.trim() ? `— ${customerSearch.trim().toUpperCase()}` : ''}
            </h2>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#55DDE0]">
              {showDemoData ? 'DEMO + LOCAL STREAM' : 'LOCAL OBSERVED'}
            </span>
          </div>

          {chronologicalEvents.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#887D8A]">
              No events match your current filters.
            </p>
          ) : (
            <div ref={timelineRef} className="relative space-y-3 pl-5">
              <div
                data-gsap="timeline-spine"
                className="absolute bottom-4 left-[7px] top-4 w-px bg-[#3D3446]"
              />

              {chronologicalEvents.map((ev) => {
                const isSelected = activeEvent?.id === ev.id;
                const dotColor =
                  ev.response.decision === 'DECLINE' || ev.response.decision === 'HOLD'
                    ? 'bg-[#FF6B9D]'
                    : 'bg-[#55DDE0]';

                return (
                  <div key={ev.id} className="relative">
                    <span
                      data-gsap="timeline-marker"
                      className={`absolute -left-5 top-4 z-10 h-3 w-3 rounded-full ring-4 ring-[#292330] ${dotColor}`}
                    />
                    <button
                      type="button"
                      data-gsap="timeline-card"
                      onClick={() => setSelectedEventId(ev.id)}
                      className={`w-full rounded-lg border p-3.5 text-left transition ${
                        isSelected
                          ? 'border-[#FF6B9D] bg-[#302A36]'
                          : 'border-[#3D3446]/70 bg-[#17151E] hover:border-[#FF6B9D]/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          <span className="text-[#887D8A]">{formatDateTimeUtc(ev.request.ts)}</span>
                          <span className="rounded border border-[#3D3446] bg-[#292330] px-1.5 py-0.5 text-[10px] text-[#FF6B9D]">
                            {sanitizeText(ev.request.type)}
                          </span>
                          <span className="text-[#55DDE0]">{formatSeqId(ev.request.seq)}</span>
                        </div>
                        <StatusBadge label={ev.response.decision} />
                      </div>
                      <div className="mt-1.5 text-xs font-semibold text-[#F8F2EE]">
                        {sanitizeText(
                          ev.request.description,
                          `${sanitizeText(ev.request.type)} — ${sanitizeText(ev.request.customer_id)}`,
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-[#B9AAB5]">
                        Customer: <span className="font-mono">{sanitizeText(ev.request.customer_id)}</span>{' '}
                        · Session: <span className="font-mono">{sanitizeText(ev.request.session_id)}</span>
                      </p>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Event Detail Panel */}
        <div className="vc-card p-5 lg:col-span-5">
          {!activeEvent ? (
            <p className="py-12 text-center text-xs text-[#887D8A]">
              Select an event on the timeline to inspect details.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-[#3D3446]/60 pb-3">
                <div>
                  <div className="font-mono text-[11px] font-semibold text-[#FF6B9D]">
                    {sanitizeText(activeEvent.request.transaction_id, formatSeqId(activeEvent.request.seq))}
                  </div>
                  <h2 className="mt-1 font-display text-base font-bold text-[#F8F2EE]">
                    {sanitizeText(activeEvent.request.type)}
                  </h2>
                </div>
                <StatusBadge label={activeEvent.response.decision} />
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#3D3446]/70 bg-[#17151E] p-3.5 text-xs">
                <div>
                  <div className="text-[10px] text-[#887D8A]">Customer ID</div>
                  <div className="mt-0.5 font-mono text-[#F8F2EE]">
                    {sanitizeText(activeEvent.request.customer_id)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#887D8A]">Sequence Number</div>
                  <div className="mt-0.5 font-mono font-semibold text-[#55DDE0]">
                    {formatSeqId(activeEvent.request.seq)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#887D8A]">Timestamp (UTC)</div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#B9AAB5]">
                    {formatDateTimeUtc(activeEvent.request.ts)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#887D8A]">Matched Rule</div>
                  <div className="mt-0.5 truncate font-mono text-[#FF6B9D]">
                    {extractMatchedRules(activeEvent.response)[0] ?? 'None matched'}
                  </div>
                </div>
              </div>

              {(activeEvent.request.ip || activeEvent.request.device_id || activeEvent.request.location) && (
                <div className="rounded-lg border border-[#3D3446]/70 bg-[#17151E] p-3.5 text-xs">
                  <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#887D8A]">
                    IP & Device Context
                  </div>
                  <div className="space-y-1 font-mono text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-[#887D8A]">IP Address:</span>
                      <span className="text-[#F8F2EE]">{sanitizeText(activeEvent.request.ip)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#887D8A]">Location:</span>
                      <span className="text-[#F8F2EE]">{sanitizeText(activeEvent.request.location)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#887D8A]">Device ID:</span>
                      <span className="text-[#55DDE0]">{sanitizeText(activeEvent.request.device_id)}</span>
                    </div>
                  </div>
                </div>
              )}

              <JsonViewer
                data={activeEvent.request}
                title="Raw Event Payload"
                maxHeightClass="max-h-52"
              />
              <JsonViewer
                data={activeEvent.response}
                title="Backend Response"
                maxHeightClass="max-h-40"
              />

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <Button
                  variant="pink"
                  size="md"
                  onClick={() => navigate(`/workbench?type=${activeEvent.request.type}`)}
                >
                  <Scale className="h-3.5 w-3.5" />
                  Open in Workbench
                </Button>
                <Button variant="neutral" size="md" onClick={() => navigate('/accounts')}>
                  <Landmark className="h-3.5 w-3.5 text-[#55DDE0]" />
                  Inspect Account
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventExplorer;
