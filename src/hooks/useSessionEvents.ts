import { useCallback, useMemo } from 'react';
import { DEMO_RULESET_DOCUMENT } from '@/mocks/demoEvents';
import { buildDemoObservationRecords } from '@/mocks/demoResponses';
import { useObservationStore, type RulesetSource } from '@/store/observationStore';
import { useSessionStore } from '@/store/sessionStore';

export function useSessionEvents() {
  const showDemoData = useSessionStore((s) => s.showDemoData);
  const setShowDemoData = useSessionStore((s) => s.setShowDemoData);
  const activeSessionId = useSessionStore((s) => s.activeSessionId);
  const setActiveSessionId = useSessionStore((s) => s.setActiveSessionId);

  const observedEvents = useObservationStore((s) => s.observedEvents);
  const observedRuleset = useObservationStore((s) => s.observedRuleset);
  const observedRulesetSource = useObservationStore((s) => s.observedRulesetSource);
  const recordObservedEvent = useObservationStore((s) => s.recordObservedEvent);
  const markHoldResolved = useObservationStore((s) => s.markHoldResolved);
  const clearObservedEvents = useObservationStore((s) => s.clearObservedEvents);
  const setRuleset = useObservationStore((s) => s.setRuleset);

  const demoEvents = useMemo(() => buildDemoObservationRecords(), []);

  const allVisibleEvents = useMemo(
    () => (showDemoData ? [...observedEvents, ...demoEvents] : observedEvents),
    [observedEvents, demoEvents, showDemoData],
  );

  const nextSeqForSession = useCallback(
    (sessionId: string) => {
      const maxSeq = observedEvents
        .filter((e) => e.request.session_id === sessionId)
        .reduce((max, e) => Math.max(max, Number(e.request.seq) || 0), 0);
      return maxSeq + 1;
    },
    [observedEvents],
  );

  const activeRuleset = useMemo(() => {
    if (observedRuleset) return observedRuleset;
    if (showDemoData) return DEMO_RULESET_DOCUMENT;
    return null;
  }, [observedRuleset, showDemoData]);

  const rulesetSource: RulesetSource = useMemo(() => {
    if (observedRuleset) return observedRulesetSource;
    if (showDemoData) return 'DEMO_SAMPLE';
    return 'NONE';
  }, [observedRuleset, observedRulesetSource, showDemoData]);

  return {
    observedEvents,
    demoEvents,
    allVisibleEvents,
    showDemoData,
    setShowDemoData,
    activeSessionId,
    setActiveSessionId,
    nextSeqForSession,
    recordObservedEvent,
    markHoldResolved,
    clearObservedEvents,
    activeRuleset,
    rulesetSource,
    setRuleset,
  };
}
