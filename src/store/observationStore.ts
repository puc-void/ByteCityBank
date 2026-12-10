import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { ClientRequestErrorRecord, HealthProbeMeasurement } from '@/types/api';
import type { AnalystResolutionRecord, ObservedEventRecord } from '@/types/decisions';
import type { RulesetDocument } from '@/types/rules';

export type RulesetSource = 'OBSERVED_EVENT' | 'LOCAL_UPLOAD' | 'DEMO_SAMPLE' | 'NONE';

export interface ObservationState {
  observedEvents: ObservedEventRecord[];
  healthHistory: HealthProbeMeasurement[];
  clientErrors: ClientRequestErrorRecord[];
  observedRuleset: RulesetDocument | null;
  observedRulesetSource: Exclude<RulesetSource, 'DEMO_SAMPLE'>;
  recordObservedEvent: (entry: ObservedEventRecord) => void;
  markHoldResolved: (holdId: string, resolution: AnalystResolutionRecord) => void;
  clearObservedEvents: () => void;
  recordHealthProbe: (probe: HealthProbeMeasurement) => void;
  logClientError: (entry: Omit<ClientRequestErrorRecord, 'id' | 'timestamp'>) => void;
  clearClientErrors: () => void;
  setRuleset: (doc: RulesetDocument | null, source: Exclude<RulesetSource, 'DEMO_SAMPLE'>) => void;
}

export const useObservationStore = create<ObservationState>()(
  persist(
    (set) => ({
      observedEvents: [],
      healthHistory: [],
      clientErrors: [],
      observedRuleset: null,
      observedRulesetSource: 'NONE',

      recordObservedEvent: (entry) =>
        set((state) => {
          const nextEvents = [entry, ...state.observedEvents].slice(0, 5000);
          let nextRuleset = state.observedRuleset;
          let nextRulesetSource = state.observedRulesetSource;

          if (
            (entry.request.type === 'SESSION_START' || entry.request.type === 'RULES_UPDATE') &&
            entry.request.ruleset &&
            typeof entry.request.ruleset === 'object'
          ) {
            nextRuleset = entry.request.ruleset as unknown as RulesetDocument;
            nextRulesetSource = 'OBSERVED_EVENT';
          }

          return {
            observedEvents: nextEvents,
            observedRuleset: nextRuleset,
            observedRulesetSource: nextRulesetSource,
          };
        }),

      markHoldResolved: (holdId, resolution) =>
        set((state) => ({
          observedEvents: state.observedEvents.map((item) =>
            item.id === holdId ? { ...item, resolvedByAnalyst: resolution } : item,
          ),
        })),

      clearObservedEvents: () => set({ observedEvents: [] }),

      recordHealthProbe: (probe) =>
        set((state) => {
          if (state.healthHistory[state.healthHistory.length - 1]?.id === probe.id) {
            return state;
          }
          return {
            healthHistory: [...state.healthHistory, probe].slice(-24),
          };
        }),

      logClientError: (entry) =>
        set((state) => ({
          clientErrors: [
            {
              ...entry,
              id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              timestamp: new Date().toISOString(),
            },
            ...state.clientErrors,
          ].slice(0, 50),
        })),

      clearClientErrors: () => set({ clientErrors: [] }),

      setRuleset: (doc, source) =>
        set({
          observedRuleset: doc,
          observedRulesetSource: source,
        }),
    }),
    {
      name: 'nw_vc_observations_v1',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
