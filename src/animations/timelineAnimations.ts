import { gsap, GSAP_DEFAULTS, shouldReduceMotion } from '@/animations/gsapConfig';

export function animateTimelineSequence(
  container: HTMLElement,
  options: { reducedMotion?: boolean; animationsEnabled?: boolean } = {},
): void {
  if (shouldReduceMotion(options.reducedMotion, options.animationsEnabled)) return;

  const spine = container.querySelector('[data-gsap="timeline-spine"]');
  const markers = container.querySelectorAll('[data-gsap="timeline-marker"]');
  const cards = container.querySelectorAll('[data-gsap="timeline-card"]');

  const tl = gsap.timeline({ defaults: { ease: GSAP_DEFAULTS.ease } });

  if (spine) {
    tl.from(spine, { scaleY: 0, transformOrigin: 'top center', duration: 0.35 }, 0);
  }
  if (markers.length > 0) {
    tl.from(
      markers,
      { scale: 0.4, opacity: 0, duration: 0.22, stagger: 0.04, clearProps: 'transform,opacity' },
      0.05,
    );
  }
  if (cards.length > 0) {
    tl.from(
      cards,
      { x: -8, opacity: 0, duration: 0.26, stagger: 0.045, clearProps: 'transform,opacity' },
      0.08,
    );
  }
}
