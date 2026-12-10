import { useRef } from 'react';
import { useGSAP } from '@/animations/gsapConfig';
import { animatePageEnter, animateShellEntry } from '@/animations/pageAnimations';
import { useSessionStore } from '@/store/sessionStore';

export function usePageEntryAnimation(deps: unknown[] = []) {
  const ref = useRef<HTMLDivElement>(null);
  const settings = useSessionStore((s) => s.settings);

  useGSAP(
    () => {
      if (ref.current) {
        animatePageEnter(ref.current, {
          reducedMotion: settings.reducedMotion,
          animationsEnabled: settings.animationsEnabled,
        });
      }
    },
    { scope: ref, dependencies: deps },
  );

  return ref;
}

export function useShellEntryAnimation() {
  const ref = useRef<HTMLDivElement>(null);
  const settings = useSessionStore((s) => s.settings);

  useGSAP(
    () => {
      if (ref.current) {
        animateShellEntry(ref.current, {
          reducedMotion: settings.reducedMotion,
          animationsEnabled: settings.animationsEnabled,
        });
      }
    },
    { scope: ref },
  );

  return ref;
}
