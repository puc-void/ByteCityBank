import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  Scale,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { z } from 'zod';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useBackendHealth } from '@/hooks/useBackendHealth';
import { usePageEntryAnimation } from '@/hooks/useGSAPAnimations';
import { useSessionEvents } from '@/hooks/useSessionEvents';
import { ApiClientError } from '@/services/apiClient';
import { simulateDemoDecision, submitDecisionEvent } from '@/services/decisionService';
import { useObservationStore } from '@/store/observationStore';
import { useSessionStore } from '@/store/sessionStore';
import type { ObservedEventRecord } from '@/types/decisions';
import type { AnalystVerdictValue, NightWatchEvent } from '@/types/events';
import {
  extractMatchedRules,
  extractReasonCodes,
  formatCurrency,
  formatSeqId,
  sanitizeText,
} from '@/utils/formatCurrency';
import { formatDateTimeUtc, formatShortTimeUtc } from '@/utils/formatDate';
import { analystNotesSchema } from '@/utils/jsonValidation';

type NotesForm = z.infer<typeof analystNotesSchema>;

const AnalystWorkbench: React.FC = () => {
  const settings = useSessionStore((s) => s.settings);
  const { currentProbe, effectiveBaseUrl } = useBackendHealth();
  const {
    observedEvents,
    allVisibleEvents,
    nextSeqForSession,
    recordObservedEvent,
    markHoldResolved,
  } = useSessionEvents();
  const logClientError = useObservationStore((s) => s.logClientError);

  const pageRef = usePageEntryAnimation();
  const [selectedHoldId, setSelectedHoldId] = useState<string | null>(null);
  const [pendingVerdict, setPendingVerdict] = useState<{
    verdict: AnalystVerdictValue;
    useDemo: boolean;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Locally observed HOLD events submitted through this frontend
  const localHolds = useMemo(
    () => observedEvents.filter((entry) => entry.response.decision === 'HOLD'),
    [observedEvents],
  );

  const activeHold = useMemo(
    () => localHolds.find((h) => h.id === selectedHoldId) ?? localHolds[0] ?? null,
    [localHolds, selectedHoldId],
  );

  const relevantHistory = useMemo(() => {
    if (!activeHold) return [];
    const sess = activeHold.request.session_id;
    const cust = activeHold.request.customer_id;
    const targetSeq = Number(activeHold.request.seq) || 0;

    return allVisibleEvents
      .filter(
        (ev) =>
          ev.id !== activeHold.id &&
          (ev.request.session_id === sess || (cust && ev.request.customer_id === cust)) &&
          (Number(ev.request.seq) || 0) <= targetSeq,
      )
      .sort((a, b) => (Number(a.request.seq) || 0) - (Number(b.request.seq) || 0))
      .slice(-5);
  }, [activeHold, allVisibleEvents]);

  const {
    register,
    getValues,
    formState: { errors },
  } = useForm<NotesForm>({
    resolver: zodResolver(analystNotesSchema),
    defaultValues: { notes: '' },
  });

  const executeVerdict = async () => {
    if (!activeHold || !pendingVerdict || submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    const nowIso = new Date().toISOString();
    const analystSeq = nextSeqForSession(activeHold.request.session_id);

    const verdictPayload: NightWatchEvent = {
      session_id: activeHold.request.session_id,
      seq: analystSeq,
      type: 'ANALYST_VERDICT',
      ts: nowIso,
      received_at: nowIso,
      ref_seq: Number(activeHold.request.seq),
      verdict: pendingVerdict.verdict,
    };

    try {
      const result = pendingVerdict.useDemo
        ? simulateDemoDecision(verdictPayload)
        : await submitDecisionEvent(verdictPayload, effectiveBaseUrl, settings.timeoutMs);

      const newRecord: ObservedEventRecord = {
        id: `${pendingVerdict.useDemo ? 'demo' : 'live'}-verdict-${Date.now()}`,
        source: pendingVerdict.useDemo ? 'DEMO_SAMPLE' : 'BACKEND_LIVE',
        request: verdictPayload,
        response: result.response,
        submittedAt: nowIso,
        latencyMs: result.latencyMs,
        httpStatus: result.status,
      };

      recordObservedEvent(newRecord);
      markHoldResolved(activeHold.id, {
        verdict: pendingVerdict.verdict,
        analystSeq,
        submittedAt: nowIso,
        notes: getValues('notes'),
        response: result.response,
      });
      setPendingVerdict(null);
    } catch (err) {
      if (err instanceof ApiClientError) {
        logClientError({
          endpoint: err.endpoint,
          statusCode: err.status > 0 ? String(err.status) : err.code,
          detail: err.message,
        });
        setSubmitError(err.status > 0 ? `HTTP ${err.status}: ${err.message}` : err.message);
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Failed to submit analyst verdict');
      }
      setPendingVerdict(null);
    } finally {
      setSubmitting(false);
    }
  };

  const backendOnline = Boolean(currentProbe?.available);

  const queueColumns: DataTableColumn<ObservedEventRecord>[] = [
    {
      key: 'seq',
      header: 'REFERENCE SEQUENCE',
      render: (r) => (
        <span className="font-mono font-semibold text-[#FF6B9D]">
          {formatSeqId(r.request.seq)}
        </span>
      ),
    },
    {
      key: 'cust',
      header: 'CUSTOMER ID',
      render: (r) => (
        <span className="font-mono text-[#F8F2EE]">{sanitizeText(r.request.customer_id)}</span>
      ),
    },
    {
      key: 'acc',
      header: 'ACCOUNT ID',
      render: (r) => (
        <span className="font-mono text-[#B9AAB5]">{sanitizeText(r.request.account_id)}</span>
      ),
    },
    {
      key: 'amt',
      header: 'AMOUNT',
      align: 'right',
      render: (r) => (
        <span className="font-mono font-semibold text-[#F8F2EE]">
          {formatCurrency(r.request.amount, sanitizeText(r.request.currency, 'USD'))}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'REASON CODE',
      render: (r) => (
        <span className="font-mono text-xs text-[#F3B85D]">
          {extractReasonCodes(r.response)[0] ?? '—'}
        </span>
      ),
    },
    {
      key: 'ts',
      header: 'EVENT TIMESTAMP',
      render: (r) => (
        <span className="font-mono text-[11px] text-[#887D8A]">
          {formatDateTimeUtc(r.request.ts)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'REVIEW STATUS',
      render: (r) =>
        r.resolvedByAnalyst ? (
          <StatusBadge label={`Reviewed (${r.resolvedByAnalyst.verdict})`} variant="ACK" />
        ) : (
          <StatusBadge label="Pending Review" variant="HOLD" />
        ),
    },
  ];

  return (
    <div ref={pageRef} className="space-y-5">
      {/* Top HOLD Event Queue Table */}
      <section className="vc-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3446]/70 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-sm font-bold text-[#F8F2EE]">HOLD Event Queue</h1>
            <StatusBadge label={`${localHolds.length} LOCAL`} variant="HOLD" />
          </div>
          <span className="font-mono text-[10px] text-[#887D8A]">
            Locally observed HOLD events submitted from this frontend
          </span>
        </div>

        {localHolds.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ShieldAlert}
              title="No locally observed HOLD events"
              description="The backend API does not provide a remote hold-queue endpoint. Submit a transaction in Decision Workbench that returns HOLD to review and dispatch ANALYST_VERDICT here."
              action={
                <Link to="/workbench?type=TRANSFER">
                  <Button variant="pink" size="md">
                    <FlaskConical className="h-3.5 w-3.5" />
                    Open Decision Workbench
                  </Button>
                </Link>
              }
            />
          </div>
        ) : (
          <DataTable
            columns={queueColumns}
            rows={localHolds}
            rowKey={(r) => r.id}
            selectedRowId={activeHold?.id ?? null}
            onRowClick={(r) => {
              setSelectedHoldId(r.id);
              setSubmitError(null);
            }}
          />
        )}
      </section>

      {/* Three-Column Stitch Investigation Grid */}
      {activeHold && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* LEFT: Queue Cards + Original Transaction */}
          <div className="space-y-4 lg:col-span-4">
            <div className="vc-card space-y-4 p-5">
              <div className="flex items-start justify-between border-b border-[#3D3446]/60 pb-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#887D8A]">
                    ORIGINAL TRANSACTION
                  </div>
                  <div className="mt-1 font-mono text-xs text-[#FF6B9D]">
                    {sanitizeText(
                      activeHold.request.transaction_id,
                      formatSeqId(activeHold.request.seq),
                    )}
                  </div>
                  <div className="mt-1 font-display text-2xl font-bold text-[#F8F2EE]">
                    {formatCurrency(
                      activeHold.request.amount,
                      sanitizeText(activeHold.request.currency, 'USD'),
                    )}
                  </div>
                </div>
                <StatusBadge label="HOLD" variant="HOLD" />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-[10px] text-[#887D8A]">Customer / Account</div>
                  <div className="mt-0.5 font-mono text-[#F8F2EE]">
                    {sanitizeText(activeHold.request.customer_id)}
                  </div>
                  <div className="font-mono text-[11px] text-[#55DDE0]">
                    {sanitizeText(activeHold.request.account_id)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#887D8A]">Counterparty</div>
                  <div className="mt-0.5 text-[#F8F2EE]">
                    {sanitizeText(activeHold.request.counterparty, 'Not specified')}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#887D8A]">Device & IP</div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#B9AAB5]">
                    {sanitizeText(activeHold.request.device_id)} ·{' '}
                    {sanitizeText(activeHold.request.ip)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#887D8A]">Triggered Rule</div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#FF6B9D]">
                    {extractMatchedRules(activeHold.response)[0] ?? 'None returned'}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[10px] uppercase tracking-wider text-[#887D8A]">
                  Reason Codes
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {extractReasonCodes(activeHold.response).map((code) => (
                    <StatusBadge key={code} label={code} variant="DECLINE" />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* MIDDLE: Relevant Event History */}
          <section className="vc-card space-y-4 p-5 lg:col-span-4">
            <div className="flex items-center justify-between border-b border-[#3D3446]/60 pb-3">
              <h2 className="font-display text-sm font-semibold text-[#F8F2EE]">
                Relevant Event History
              </h2>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#887D8A]">
                CHRONOLOGICAL
              </span>
            </div>

            {relevantHistory.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#887D8A]">
                No preceding events recorded for this session/customer.
              </p>
            ) : (
              <div className="relative space-y-4 pl-4">
                <div className="absolute bottom-2 left-[5px] top-2 w-px bg-[#3D3446]" />
                {relevantHistory.map((ev, idx) => (
                  <div key={ev.id} className="relative">
                    <span
                      className={`absolute -left-4 top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-[#292330] ${
                        idx === relevantHistory.length - 1 ? 'bg-[#FF6B9D]' : 'bg-[#55DDE0]'
                      }`}
                    />
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <span className="text-[#887D8A]">{formatShortTimeUtc(ev.request.ts)}</span>
                      <span
                        className={
                          idx === relevantHistory.length - 1
                            ? 'font-semibold text-[#FF6B9D]'
                            : 'font-semibold text-[#55DDE0]'
                        }
                      >
                        {sanitizeText(ev.request.type)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#B9AAB5]">
                      {sanitizeText(
                        ev.request.description,
                        sanitizeText(ev.response.explanation, formatSeqId(ev.request.seq)),
                      )}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* RIGHT: Analyst Decision & Notes */}
          <section className="vc-card flex flex-col justify-between p-5 lg:col-span-4">
            <div className="space-y-4">
              <div className="flex items-start justify-between border-b border-[#3D3446]/60 pb-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#F8F2EE]">
                    Analyst Decision & Notes
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#887D8A]">
                    Document findings before dispatching ANALYST_VERDICT
                  </p>
                </div>
                <Scale className="h-4 w-4 text-[#FF6B9D]" />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-[#B9AAB5]">
                  Analyst Notes
                </label>
                <textarea
                  rows={5}
                  placeholder="Document investigation findings, verification outcome, or escalation rationale..."
                  {...register('notes')}
                  className="w-full rounded-lg border border-[#3D3446] bg-[#17151E] p-3 text-xs text-[#F8F2EE] placeholder:text-[#887D8A] focus:border-[#FF6B9D] focus:outline-none"
                />
                {errors.notes && (
                  <p className="mt-1 text-xs text-[#EF6475]">{errors.notes.message}</p>
                )}
              </div>

              {submitError && (
                <div className="flex items-start gap-2 rounded-lg border border-[#EF6475]/45 bg-[#EF6475]/10 p-2.5 text-xs text-[#EF6475]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {activeHold.resolvedByAnalyst && (
                <div className="rounded-lg border border-[#43C99A]/45 bg-[#43C99A]/10 p-3 text-xs text-[#43C99A]">
                  Verdict dispatched: <strong>{activeHold.resolvedByAnalyst.verdict}</strong> (
                  {formatSeqId(activeHold.resolvedByAnalyst.analystSeq)}) → Backend returned{' '}
                  <strong>{activeHold.resolvedByAnalyst.response.decision}</strong>
                </div>
              )}
            </div>

            <div className="mt-4 space-y-2.5">
              <Button
                variant="danger"
                size="md"
                className="w-full"
                disabled={submitting}
                onClick={() =>
                  setPendingVerdict({
                    verdict: 'FRAUD',
                    useDemo: !backendOnline && settings.demoModeEnabled,
                  })
                }
              >
                <XCircle className="h-4 w-4" />
                Confirm Fraud
              </Button>
              <Button
                variant="cyan"
                size="md"
                className="w-full"
                disabled={submitting}
                onClick={() =>
                  setPendingVerdict({
                    verdict: 'LEGIT',
                    useDemo: !backendOnline && settings.demoModeEnabled,
                  })
                }
              >
                <CheckCircle2 className="h-4 w-4" />
                Mark as Legitimate
              </Button>
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingVerdict)}
        title={`Confirm Analyst Verdict: ${pendingVerdict?.verdict ?? ''}`}
        description={
          pendingVerdict?.useDemo
            ? `Backend is offline. Simulate ANALYST_VERDICT (${pendingVerdict.verdict}) for ref_seq ${activeHold?.request.seq} in Demo Mode?`
            : `Send ANALYST_VERDICT (${pendingVerdict?.verdict}) for session ${activeHold?.request.session_id}, ref_seq ${activeHold?.request.seq} to POST /decide?`
        }
        confirmLabel={pendingVerdict?.verdict === 'FRAUD' ? 'Confirm Fraud' : 'Mark as Legitimate'}
        variant={pendingVerdict?.verdict === 'FRAUD' ? 'danger' : 'primary'}
        busy={submitting}
        onConfirm={executeVerdict}
        onCancel={() => setPendingVerdict(null)}
      />
    </div>
  );
};

export default AnalystWorkbench;
