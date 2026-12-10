import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AppSettings } from '@/types/api';
import { DEFAULT_APP_SETTINGS } from '@/utils/config';

export interface SessionState {
  settings: AppSettings;
  activeSessionId: string;
  showDemoData: boolean;
  updateSettings: (next: AppSettings) => void;
  resetSettings: () => void;
  setActiveSessionId: (sessionId: string) => void;
  setShowDemoData: (show: boolean) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      settings: {
        ...DEFAULT_APP_SETTINGS,
        operatorName: 'M. Vance',
        operatorRole: 'Lead Analyst (Demo)',
      },
      activeSessionId: 'SES-VC-04',
      showDemoData: true,
      updateSettings: (next) => set({ settings: next }),
      resetSettings: () =>
        set({
          settings: {
            ...DEFAULT_APP_SETTINGS,
            operatorName: 'M. Vance',
            operatorRole: 'Lead Analyst (Demo)',
          },
        }),
      setActiveSessionId: (sessionId) =>
        set({ activeSessionId: sessionId.trim() || 'SES-VC-04' }),
      setShowDemoData: (show) => set({ showDemoData: show }),
    }),
    {
      name: 'nw_vc_session_v1',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
