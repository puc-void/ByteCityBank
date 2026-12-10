import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

export function shouldReduceMotion(userPrefersReducedMotion = false, animationsEnabled = true): boolean {
  if (!animationsEnabled || userPrefersReducedMotion) {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

export const GSAP_DEFAULTS = {
  ease: 'power2.out',
  fastDuration: 0.22,
  normalDuration: 0.34,
  staggerDelay: 0.045,
} as const;

export { gsap, useGSAP };
