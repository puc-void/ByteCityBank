import { gsap, GSAP_DEFAULTS, shouldReduceMotion } from '@/animations/gsapConfig';

export function animateDrawerOpen(
  drawerEl: HTMLElement,
  overlayEl?: HTMLElement | null,
  options: { reducedMotion?: boolean; animationsEnabled?: boolean } = {},
): void {
  if (shouldReduceMotion(options.reducedMotion, options.animationsEnabled)) return;

  if (overlayEl) {
    gsap.fromTo(
      overlayEl,
      { opacity: 0 },
      { opacity: 1, duration: 0.2, ease: 'power1.out' },
    );
  }

  gsap.fromTo(
    drawerEl,
    { x: 36, opacity: 0 },
    {
      x: 0,
      opacity: 1,
      duration: GSAP_DEFAULTS.normalDuration,
      ease: GSAP_DEFAULTS.ease,
      clearProps: 'transform,opacity',
    },
  );
}

export function animateDrawerClose(
  drawerEl: HTMLElement,
  overlayEl: HTMLElement | null,
  onComplete: () => void,
  options: { reducedMotion?: boolean; animationsEnabled?: boolean } = {},
): void {
  if (shouldReduceMotion(options.reducedMotion, options.animationsEnabled)) {
    onComplete();
    return;
  }

  const tl = gsap.timeline({ onComplete });
  if (overlayEl) {
    tl.to(overlayEl, { opacity: 0, duration: 0.16, ease: 'power1.in' }, 0);
  }
  tl.to(
    drawerEl,
    { x: 32, opacity: 0, duration: 0.18, ease: 'power2.in' },
    0,
  );
}

export function animateModalOpen(
  modalEl: HTMLElement,
  options: { reducedMotion?: boolean; animationsEnabled?: boolean } = {},
): void {
  if (shouldReduceMotion(options.reducedMotion, options.animationsEnabled)) return;

  gsap.fromTo(
    modalEl,
    { scale: 0.96, opacity: 0 },
    {
      scale: 1,
      opacity: 1,
      duration: 0.2,
      ease: GSAP_DEFAULTS.ease,
      clearProps: 'transform,opacity',
    },
  );
}
