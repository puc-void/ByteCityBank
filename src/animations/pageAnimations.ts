import { gsap, GSAP_DEFAULTS, shouldReduceMotion } from '@/animations/gsapConfig';

export function animateShellEntry(
  container: HTMLElement,
  options: { reducedMotion?: boolean; animationsEnabled?: boolean } = {},
): void {
  if (shouldReduceMotion(options.reducedMotion, options.animationsEnabled)) return;

  const sidebar = container.querySelector('[data-gsap="sidebar"]');
  const topbar = container.querySelector('[data-gsap="topbar"]');
  const main = container.querySelector('[data-gsap="main-content"]');

  const tl = gsap.timeline({ defaults: { ease: GSAP_DEFAULTS.ease } });
  if (sidebar) {
    tl.from(sidebar, { x: -18, opacity: 0, duration: 0.3, clearProps: 'transform,opacity' }, 0);
  }
  if (topbar) {
    tl.from(topbar, { y: -8, opacity: 0, duration: 0.25, clearProps: 'transform,opacity' }, 0.06);
  }
  if (main) {
    tl.from(main, { y: 10, opacity: 0, duration: 0.3, clearProps: 'transform,opacity' }, 0.1);
  }
}

export function animatePageEnter(
  root: HTMLElement,
  options: { reducedMotion?: boolean; animationsEnabled?: boolean } = {},
): void {
  if (shouldReduceMotion(options.reducedMotion, options.animationsEnabled)) return;

  gsap.from(root, {
    y: 10,
    opacity: 0,
    duration: GSAP_DEFAULTS.normalDuration,
    ease: GSAP_DEFAULTS.ease,
    clearProps: 'transform,opacity',
  });

  const kpiCards = root.querySelectorAll('[data-gsap="kpi-card"]');
  if (kpiCards.length > 0) {
    gsap.from(kpiCards, {
      y: 10,
      opacity: 0,
      duration: 0.28,
      stagger: GSAP_DEFAULTS.staggerDelay,
      ease: GSAP_DEFAULTS.ease,
      clearProps: 'transform,opacity',
    });
  }
}

export function animateDecisionReveal(
  panel: HTMLElement,
  options: { reducedMotion?: boolean; animationsEnabled?: boolean } = {},
): void {
  if (shouldReduceMotion(options.reducedMotion, options.animationsEnabled)) return;

  const blocks = panel.querySelectorAll('[data-gsap="decision-item"]');
  gsap.from(panel, {
    y: 8,
    opacity: 0,
    duration: 0.26,
    ease: GSAP_DEFAULTS.ease,
    clearProps: 'transform,opacity',
  });
  if (blocks.length > 0) {
    gsap.from(blocks, {
      y: 6,
      opacity: 0,
      duration: 0.24,
      stagger: 0.04,
      ease: GSAP_DEFAULTS.ease,
      clearProps: 'transform,opacity',
    });
  }
}
