import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { json as jsonLang } from '@codemirror/lang-json';
import { oneDark } from '@codemirror/theme-one-dark';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Eraser,
  Loader2,
  Play,
  Scale,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useGSAP } from '@/animations/gsapConfig';
import { animateDecisionReveal } from '@/animations/pageAnimations';
import { Button } from '@/components/common/Button';
import { JsonViewer } from '@/components/common/JsonViewer';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useBackendHealth } from '@/hooks/useBackendHealth';
import { usePageEntryAnimation } from '@/hooks/useGSAPAnimations';
import { useSessionEvents } from '@/hooks/useSessionEvents';
import { EVENT_TEMPLATE_PRESETS, getPresetForEventType } from '@/mocks/demoEvents';
import { ApiClientError } from '@/services/apiClient';
import { simulateDemoDecision, submitDecisionEvent } from '@/services/decisionService';
import { useObservationStore } from '@/store/observationStore';
import { useSessionStore } from '@/store/sessionStore';
import type { DecisionResponse, ObservedEventRecord } from '@/types/decisions';
import { EVENT_TYPES, type EventType, type NightWatchEvent } from '@/types/events';
import {
  extractActions,
  extractBalanceAfter,
  extractMatchedRules,
  extractReasonCodes,
  formatCurrency,
  sanitizeText,
} from '@/utils/formatCurrency';
import { formatDateTimeUtc } from '@/utils/formatDate';
import { validateEventJsonString } from '@/utils/jsonValidation';

const LazyCodeMirror = lazy(() => import('@uiw/react-codemirror'));

interface SubmissionError {
  httpStatus: number;
  code: string;
  message: string;
  details?: unknown;
}

const DecisionWorkbench: React.FC = () => {
  const [searchParams] = useSearchParams();
  const settings = useSessionStore((s) => s.settings);
  const { currentProbe, effectiveBaseUrl } = useBackendHealth();
  const {
    activeSessionId,
    nextSeqForSession,
    observedEvents,
    recordObservedEvent,
    activeRuleset,
  } = useSessionEvents();
  const logClientError = useObservationStore((s) => s.logClientError);

  const pageRef = usePageEntryAnimation();
  const resultPanelRef = useRef<HTMLDivElement>(null);
  const inFlightRef = useRef(false);

  const initialTypeParam = searchParams.get('type');
  const initialType: EventType = EVENT_TYPES.includes(initialTypeParam as EventType)
    ? (initialTypeParam as EventType)
    : 'TRANSFER';

  const [selectedType, setSelectedType] = useState<EventType>(initialType);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    () => EVENT_TEMPLATE_PRESETS.find((p) => p.type === initialType)?.id ?? 'transfer',
  );
  const [jsonText, setJsonText] = useState<string>(() =>
    JSON.stringify(
      getPresetForEventType(initialType, activeSessionId, nextSeqForSession(activeSessionId)),
      null,
      2,
    ),
  );
  const [copied, setCopied] = useState(false);
  const [explicitValidationMsg, setExplicitValidationMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<ObservedEventRecord | null>(null);
  const [submitError, setSubmitError] = useState<SubmissionError | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);

  useEffect(() => {
    const paramType = searchParams.get('type');
    if (paramType && EVENT_TYPES.includes(paramType as EventType)) {
      const t = paramType as EventType;
      const preset = EVENT_TEMPLATE_PRESETS.find((p) => p.type === t);
      setSelectedType(t);
      if (preset) setSelectedPresetId(preset.id);
      setJsonText(
        JSON.stringify(
          getPresetForEventType(t, activeSessionId, nextSeqForSession(activeSessionId)),
          null,
          2,
        ),
      );
      setSubmitError(null);
      setExplicitValidationMsg(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useGSAP(
    () => {
      if (lastResult && resultPanelRef.current) {
        animateDecisionReveal(resultPanelRef.current, {
          reducedMotion: settings.reducedMotion,
          animationsEnabled: settings.animationsEnabled,
        });
      }
    },
    { dependencies: [lastResult?.id] },
  );

  const validation = useMemo(() => validateEventJsonString(jsonText), [jsonText]);

  const duplicateSeqMatch = useMemo(() => {
    if (!validation.valid || !validation.parsed) return false;
    const sess = String(validation.parsed.session_id ?? '');
    const seq = Number(validation.parsed.seq);
    return observedEvents.some(
      (e) => e.request.session_id === sess && Number(e.request.seq) === seq,
    );
  }, [validation, observedEvents]);

  const loadByType = useCallback(
    (type: EventType) => {
      const preset = EVENT_TEMPLATE_PRESETS.find((p) => p.type === type);
      setSelectedType(type);
      if (preset) setSelectedPresetId(preset.id);
      const seq = nextSeqForSession(activeSessionId);
      setJsonText(JSON.stringify(getPresetForEventType(type, activeSessionId, seq), null, 2));
      setSubmitError(null);
      setExplicitValidationMsg(null);
    },
    [activeSessionId, nextSeqForSession],
  );

  const loadByPresetId = useCallback(
    (presetId: string) => {
      const preset = EVENT_TEMPLATE_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setSelectedPresetId(preset.id);
      setSelectedType(preset.type);
      const seq = nextSeqForSession(activeSessionId);
      const payload = preset.build(activeSessionId, seq, new Date().toISOString());
      setJsonText(JSON.stringify(payload, null, 2));
      setSubmitError(null);
      setExplicitValidationMsg(null);
    },
    [activeSessionId, nextSeqForSession],
  );

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      setJsonText(JSON.stringify(parsed, null, 2));
      setExplicitValidationMsg('Formatted JSON cleanly.');
    } catch {
      setExplicitValidationMsg(null);
    }
  };

  const handleValidateJson = () => {
    const check = validateEventJsonString(jsonText);
    if (check.valid) {
      setExplicitValidationMsg('Valid JSON & Official Event Schema verified.');
    } else {
      setExplicitValidationMsg(null);
    }
  };

  const handleClearEditor = () => {
    setJsonText('{\n  \n}');
    setExplicitValidationMsg(null);
  };

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopied(true);
      globalThis.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked
    }
  };

  const handleSubmit = async () => {
    if (!validation.valid || !validation.parsed || inFlightRef.current) return;
    inFlightRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    const payload = validation.parsed as NightWatchEvent;

    try {
      const res = await submitDecisionEvent(payload, effectiveBaseUrl, settings.timeoutMs);
      const record: ObservedEventRecord = {
        id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        source: 'BACKEND_LIVE',
        request: payload,
        response: res.response,
        submittedAt: new Date().toISOString(),
        latencyMs: res.latencyMs,
        httpStatus: res.status,
      };
      recordObservedEvent(record);
      setLastResult(record);
    } catch (err) {
      if (err instanceof ApiClientError) {
        logClientError({
          endpoint: err.endpoint,
          statusCode: err.status > 0 ? String(err.status) : err.code,
          detail: err.message,
        });
        setSubmitError({
          httpStatus: err.status,
          code: err.code,
          message: err.message,
          details: err.details,
        });
      } else {
        const msg = err instanceof Error ? err.message : 'Unexpected submission failure';
        logClientError({
          endpoint: 'POST /decide',
          statusCode: 'ERROR',
          detail: msg,
        });
        setSubmitError({
          httpStatus: 0,
          code: 'UNKNOWN',
          message: msg,
        });
      }
    } finally {
      inFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSimulateDemo = () => {
    if (!validation.valid || !validation.parsed) return;
    const payload = validation.parsed as NightWatchEvent;
    const res = simulateDemoDecision(payload);
    const record: ObservedEventRecord = {
      id: `demo-sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      source: 'DEMO_SAMPLE',
      request: payload,
      response: res.response,
      submittedAt: new Date().toISOString(),
      latencyMs: res.latencyMs,
      httpStatus: res.status,
    };
    recordObservedEvent(record);
    setLastResult(record);
    setSubmitError(null);
  };

  const backendOnline = Boolean(currentProbe?.available);
  const response: DecisionResponse | null = lastResult?.response ?? null;
  const reasonCodes = response ? extractReasonCodes(response) : [];
  const matchedRules = response ? extractMatchedRules(response) : [];
  const actions = response ? extractActions(response) : [];
  const balanceAfter = response ? extractBalanceAfter(response) : null;
  const factsEntries = response?.facts ? Object.entries(response.facts) : [];

  const decisionBannerStyle = (decision: string) => {
    switch (decision) {
      case 'APPROVE':
        return 'border-[#43C99A]/45 bg-[#43C99A]/12 text-[#43C99A]';
      case 'HOLD':
        return 'border-[#F3B85D]/45 bg-[#F3B85D]/12 text-[#F3B85D]';
      case 'DECLINE':
        return 'border-[#EF6475]/45 bg-[#EF6475]/12 text-[#EF6475]';
      default:
        return 'border-[#55DDE0]/45 bg-[#55DDE0]/12 text-[#55DDE0]';
    }
  };

  return (
    <div ref={pageRef} className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8F2EE]">
            Decision Workbench
          </h1>
          <p className="mt-1 text-xs text-[#B9AAB5]">
            Simulate, validate, and inspect real-time transaction risk evaluations via{' '}
            <code className="font-mono text-[#55DDE0]">POST /decide</code>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span className="rounded border border-[#3D3446] bg-[#292330] px-2.5 py-1 text-[#B9AAB5]">
            LATENCY:{' '}
            <span className="text-[#55DDE0]">
              {lastResult
                ? `${lastResult.latencyMs}ms`
                : currentProbe?.latencyMs
                  ? `${currentProbe.latencyMs}ms`
                  : '—'}
            </span>
          </span>
          <span className="rounded border border-[#3D3446] bg-[#292330] px-2.5 py-1 text-[#B9AAB5]">
            RULESET:{' '}
            <span className="text-[#FF6B9D]">
              {sanitizeText(activeRuleset?.version, 'OBSERVED-NONE')}
            </span>
          </span>
        </div>
      </div>

      {/* Two-Column Split */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* LEFT: Event Input */}
        <section className="vc-card flex flex-col justify-between p-5 xl:col-span-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#3D3446]/70 pb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F8F2EE]">
                <Code2 className="h-4 w-4 text-[#55DDE0]" />
                <span>Event Input</span>
              </div>
              <StatusBadge
                label={validation.valid ? 'VALID JSON' : 'INVALID JSON'}
                variant={validation.valid ? 'ACK' : 'DECLINE'}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-[#B9AAB5]">
                  Event Type
                </label>
                <select
                  value={selectedType}
                  onChange={(e) => loadByType(e.target.value as EventType)}
                  className="w-full rounded-lg border border-[#3D3446] bg-[#17151E] px-3 py-2 font-mono text-xs text-[#F8F2EE] focus:border-[#FF6B9D] focus:outline-none"
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-[#B9AAB5]">
                  Example Payload
                </label>
                <select
                  value={selectedPresetId}
                  onChange={(e) => loadByPresetId(e.target.value)}
                  className="w-full rounded-lg border border-[#3D3446] bg-[#17151E] px-3 py-2 text-xs text-[#F8F2EE] focus:border-[#FF6B9D] focus:outline-none"
                >
                  {EVENT_TEMPLATE_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-[#887D8A]">
                <span>Payload (application/json)</span>
                <div className="flex items-center gap-3">
                  <span>UTF-8 · 2-space indent</span>
                  <button
                    type="button"
                    onClick={handleCopyPayload}
                    className="inline-flex items-center gap-1 text-[#B9AAB5] hover:text-[#F8F2EE]"
                  >
                    <Copy className="h-3 w-3" />
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-[#3D3446] bg-[#17151E]">
                <Suspense
                  fallback={
                    <div className="flex h-[340px] items-center justify-center font-mono text-xs text-[#887D8A]">
                      Loading CodeMirror 6 JSON editor...
                    </div>
                  }
                >
                  <LazyCodeMirror
                    value={jsonText}
                    height="340px"
                    theme={oneDark}
                    extensions={[jsonLang()]}
                    onChange={(val) => {
                      setJsonText(val);
                      setExplicitValidationMsg(null);
                    }}
                    basicSetup={{
                      lineNumbers: true,
                      foldGutter: true,
                      highlightActiveLine: true,
                      autocompletion: true,
                    }}
                    className="text-xs"
                  />
                </Suspense>
              </div>
            </div>

            {explicitValidationMsg && validation.valid && (
              <div className="font-mono text-xs text-[#43C99A]">{explicitValidationMsg}</div>
            )}

            {!validation.valid && (
              <div className="rounded-lg border border-[#EF6475]/45 bg-[#EF6475]/10 px-3 py-2 text-xs text-[#EF6475]">
                <ul className="space-y-0.5 font-mono text-[11px]">
                  {validation.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {duplicateSeqMatch && (
              <div className="flex items-start gap-2 rounded-lg border border-[#F3B85D]/40 bg-[#F3B85D]/10 p-2.5 text-xs text-[#F3B85D]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Sequence <code className="font-mono">{String(validation.parsed?.seq)}</code> in{' '}
                  <code className="font-mono">{String(validation.parsed?.session_id)}</code> was
                  already recorded locally. Resubmitting may trigger HTTP 409 Conflict.
                </span>
              </div>
            )}
          </div>

          <div className="mt-4 space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <Button variant="neutral" size="md" onClick={handleFormatJson}>
                <Sparkles className="h-3.5 w-3.5 text-[#55DDE0]" />
                Format JSON
              </Button>
              <Button variant="neutral" size="md" onClick={handleValidateJson}>
                <CheckCircle2 className="h-3.5 w-3.5 text-[#43C99A]" />
                Validate JSON
              </Button>
              <Button variant="neutral" size="md" onClick={handleClearEditor}>
                <Eraser className="h-3.5 w-3.5 text-[#B9AAB5]" />
                Clear Editor
              </Button>
              <Button
                variant="pink"
                size="md"
                disabled={!validation.valid || isSubmitting}
                onClick={handleSubmit}
              >
                {isSubmitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                {isSubmitting ? 'Sending...' : 'Submit Event'}
              </Button>
            </div>

            {(!backendOnline || submitError) && settings.demoModeEnabled && (
              <Button
                variant="neutral"
                size="md"
                className="w-full border-[#F3B85D]/40"
                disabled={!validation.valid || isSubmitting}
                onClick={handleSimulateDemo}
              >
                <Play className="h-3.5 w-3.5 text-[#F3B85D]" />
                Simulate in Demo Mode (Synthetic — Backend Offline)
              </Button>
            )}
          </div>
        </section>

        {/* RIGHT: Decision Output */}
        <section className="vc-card p-5 xl:col-span-6">
          <div className="flex items-center justify-between border-b border-[#3D3446]/70 pb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F8F2EE]">
              <Scale className="h-4 w-4 text-[#FF6B9D]" />
              <span>Decision Output</span>
            </div>
            <span className="font-mono text-[11px] text-[#887D8A]">
              {lastResult
                ? `EVALUATED: ${formatDateTimeUtc(lastResult.submittedAt)}`
                : 'POST /decide'}
            </span>
          </div>

          {submitError && (
            <div className="mt-4 rounded-lg border border-[#EF6475]/50 bg-[#EF6475]/10 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#EF6475]">
                  <AlertTriangle className="h-4 w-4" />
                  {submitError.httpStatus > 0
                    ? `HTTP ${submitError.httpStatus} Error`
                    : `Connection Error (${submitError.code})`}
                </div>
                {submitError.httpStatus > 0 && (
                  <StatusBadge label={`HTTP ${submitError.httpStatus}`} variant="DECLINE" />
                )}
              </div>
              <p className="mt-2 text-xs text-[#F8F2EE]">{submitError.message}</p>
              {submitError.details !== undefined && (
                <div className="mt-3">
                  <JsonViewer
                    data={submitError.details}
                    title="Backend Error Body"
                    maxHeightClass="max-h-48"
                  />
                </div>
              )}
            </div>
          )}

          {!lastResult || !response ? (
            !submitError && (
              <div className="flex h-[450px] flex-col items-center justify-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#3D3446] bg-[#302A36] text-[#887D8A]">
                  <Scale className="h-5 w-5" />
                </div>
                <h2 className="mt-3 font-display text-sm font-semibold text-[#F8F2EE]">
                  Waiting for event submission
                </h2>
                <p className="mt-1 max-w-sm text-xs text-[#B9AAB5]">
                  Validate an event payload on the left and submit it to{' '}
                  <code className="font-mono text-[#55DDE0]">POST /decide</code> to inspect the
                  authoritative backend response.
                </p>
              </div>
            )
          ) : (
            <div ref={resultPanelRef} className="mt-4 space-y-4">
              {/* Final Decision Card */}
              <div
                data-gsap="decision-item"
                className="rounded-lg border border-[#3D3446] bg-[#17151E] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg border font-mono text-sm font-bold ${decisionBannerStyle(
                        response.decision,
                      )}`}
                    >
                      {response.decision.slice(0, 1)}
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#887D8A]">
                        FINAL DECISION{' '}
                        {lastResult.source === 'DEMO_SAMPLE' ? '· DEMO SIMULATION' : '· LIVE'}
                      </div>
                      <div className="font-display text-xl font-bold text-[#F8F2EE]">
                        {response.decision}
                      </div>
                    </div>
                  </div>

                  <StatusBadge
                    label={sanitizeText(response.status, `HTTP ${lastResult.httpStatus}`)}
                    variant="ACK"
                  />
                </div>

                <div className="mt-3 grid grid-cols-4 gap-2">
                  {(['APPROVE', 'HOLD', 'DECLINE', 'ACK'] as const).map((d) => (
                    <div
                      key={d}
                      className={`rounded border py-1.5 text-center font-mono text-[10px] font-semibold ${
                        response.decision === d
                          ? decisionBannerStyle(d)
                          : 'border-[#3D3446]/60 bg-[#211B28] text-[#887D8A]'
                      }`}
                    >
                      {d}
                    </div>
                  ))}
                </div>
              </div>

              {/* Balance After + Facts */}
              <div data-gsap="decision-item" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-[#3D3446]/80 bg-[#17151E] p-3.5">
                  <div className="text-[11px] text-[#887D8A]">Balance After</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#F8F2EE]">
                    {balanceAfter !== null
                      ? formatCurrency(
                          balanceAfter,
                          sanitizeText(lastResult.request.currency, 'USD'),
                        )
                      : 'Not returned'}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#887D8A]">
                    Authoritative backend value
                  </div>
                </div>

                <div className="rounded-lg border border-[#3D3446]/80 bg-[#17151E] p-3.5">
                  <div className="text-[11px] text-[#887D8A]">Computed Facts</div>
                  {factsEntries.length > 0 ? (
                    <div className="mt-1.5 space-y-1 font-mono text-[11px]">
                      {factsEntries.slice(0, 3).map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-2">
                          <span className="truncate text-[#887D8A]">{k}</span>
                          <span className="font-semibold text-[#F3B85D]">{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-1.5 text-xs text-[#887D8A]">No facts returned</div>
                  )}
                </div>
              </div>

              {/* Reason Codes */}
              <div data-gsap="decision-item">
                <div className="mb-1.5 text-[11px] font-medium text-[#B9AAB5]">Reason Codes</div>
                <div className="flex flex-wrap gap-1.5">
                  {reasonCodes.length > 0 ? (
                    reasonCodes.map((code) => (
                      <StatusBadge key={code} label={code} variant="PINK" />
                    ))
                  ) : (
                    <span className="text-xs text-[#887D8A]">None returned</span>
                  )}
                </div>
              </div>

              {/* Matched Rules */}
              <div data-gsap="decision-item">
                <div className="mb-1.5 text-[11px] font-medium text-[#B9AAB5]">Matched Rules</div>
                <div className="space-y-1.5">
                  {matchedRules.length > 0 ? (
                    matchedRules.map((rule) => (
                      <div
                        key={rule}
                        className="flex items-center justify-between rounded-lg border border-[#3D3446]/80 bg-[#17151E] px-3 py-2 font-mono text-xs text-[#F8F2EE]"
                      >
                        <span>{rule}</span>
                        <span className="text-[10px] text-[#FF9B71]">MATCHED</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-[#887D8A]">No rule IDs matched</div>
                  )}
                </div>
              </div>

              {/* Actions Triggered */}
              <div data-gsap="decision-item">
                <div className="mb-1.5 text-[11px] font-medium text-[#B9AAB5]">
                  Actions Triggered
                </div>
                <div className="space-y-1.5">
                  {actions.length > 0 ? (
                    actions.map((act) => (
                      <div
                        key={act}
                        className="flex items-center gap-2 rounded-lg border border-[#55DDE0]/30 bg-[#17151E] px-3 py-2 font-mono text-xs text-[#55DDE0]"
                      >
                        <Zap className="h-3.5 w-3.5 shrink-0" />
                        <span>{act}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-[#887D8A]">No actions triggered</div>
                  )}
                </div>
              </div>

              {/* Raw JSON Accordion */}
              <div data-gsap="decision-item" className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowRawJson((v) => !v)}
                  className="flex w-full items-center justify-between rounded-lg border border-[#3D3446] bg-[#17151E] px-4 py-2 text-xs font-medium text-[#F8F2EE] hover:border-[#FF6B9D]/50"
                >
                  <span className="font-mono">{'<>'} Raw JSON Response</span>
                  {showRawJson ? (
                    <ChevronDown className="h-4 w-4 text-[#B9AAB5]" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-[#B9AAB5]" />
                  )}
                </button>
                {showRawJson && <JsonViewer data={response} maxHeightClass="max-h-56" />}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default DecisionWorkbench;
