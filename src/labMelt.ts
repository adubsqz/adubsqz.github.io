import gsap from 'gsap';
import type { PageView } from './types';

export type MeltDurations = { out: number; in: number };

let activeMeltTl: gsap.core.Timeline | null = null;

/** Kill an in-flight Lab melt so a new nav can take over. */
export function killActiveMelt(stage?: HTMLElement | null): void {
  if (activeMeltTl) {
    activeMeltTl.kill();
    activeMeltTl = null;
  }
  if (stage) {
    gsap.set(stage, { clearProps: 'filter,opacity,transform,transformOrigin' });
  }
}

/**
 * Instant transitions in Vitest; honor prefers-reduced-motion in the browser.
 * Exported for unit coverage of the decision branches.
 */
export function resolveMeltDurations(
  options: {
    mode?: string;
    matchMedia?: ((query: string) => MediaQueryList) | undefined;
  } = {},
): MeltDurations {
  const mode = options.mode ?? import.meta.env.MODE;
  if (mode === 'test') {
    return { out: 0, in: 0 };
  }
  const mm = options.matchMedia ?? window.matchMedia.bind(window);
  if (mm('(prefers-reduced-motion: reduce)').matches) {
    return { out: 0, in: 0 };
  }
  return { out: 0.55, in: 0.7 };
}

/**
 * Melts the current stage out, swaps the SPA view, then solidifies the next stage in.
 * Lab arrivals get the full droop; leaving Lab uses a softer reverse.
 */
export function runViewMelt(options: {
  stage: HTMLElement;
  next: PageView;
  from: PageView;
  setView: (view: PageView) => void;
  onSettled?: () => void;
  /** Override timing (tests / reduced-motion callers). */
  durations?: MeltDurations;
}): gsap.core.Timeline | null {
  const { stage, next, from, setView, onSettled } = options;
  const { out: outDur, in: inDur } = options.durations ?? resolveMeltDurations();
  const enteringLab = next === 'lab';
  const leavingLab = from === 'lab' && next !== 'lab';

  if (outDur === 0 && inDur === 0) {
    setView(next);
    window.scrollTo(0, 0);
    onSettled?.();
    return null;
  }

  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    onComplete: () => {
      gsap.set(stage, { clearProps: 'filter,opacity,transform,transformOrigin' });
      activeMeltTl = null;
      onSettled?.();
    },
  });

  if (enteringLab) {
    tl.to(stage, {
      filter: 'blur(10px) brightness(0.92) saturate(0.85)',
      scaleY: 1.12,
      y: 36,
      skewX: 1.2,
      opacity: 0.08,
      transformOrigin: '50% 100%',
      duration: outDur,
      ease: 'power3.in',
    });
  } else if (leavingLab) {
    tl.to(stage, {
      filter: 'blur(6px)',
      scaleY: 0.96,
      y: -12,
      opacity: 0.12,
      transformOrigin: '50% 0%',
      duration: outDur * 0.75,
      ease: 'power2.in',
    });
  } else {
    tl.to(stage, {
      autoAlpha: 0,
      y: 10,
      duration: Math.min(0.28, outDur),
      ease: 'power2.in',
    });
  }

  tl.add(() => {
    setView(next);
    window.scrollTo(0, 0);
  });

  if (enteringLab) {
    tl.fromTo(
      stage,
      {
        filter: 'blur(14px) brightness(1.05)',
        scaleY: 0.88,
        y: -28,
        skewX: -0.8,
        opacity: 0,
        transformOrigin: '50% 0%',
      },
      {
        filter: 'blur(0px) brightness(1)',
        scaleY: 1,
        y: 0,
        skewX: 0,
        opacity: 1,
        duration: inDur,
        ease: 'power3.out',
      },
    );
  } else {
    tl.fromTo(
      stage,
      { autoAlpha: 0, y: 14, filter: 'blur(4px)' },
      {
        autoAlpha: 1,
        y: 0,
        filter: 'blur(0px)',
        duration: inDur * 0.7,
        ease: 'power2.out',
      },
    );
  }

  activeMeltTl = tl;
  return tl;
}

/** Shared nav helper so the missing-stage branch stays unit-testable. */
export function requestViewChange(options: {
  stage: HTMLElement | null;
  next: PageView;
  from: PageView;
  busy: boolean;
  setView: (view: PageView) => void;
  setBusy: (busy: boolean) => void;
  melt?: typeof runViewMelt;
}): void {
  const { stage, next, from, setView, setBusy } = options;
  if (next === from) return;

  const touchesLab = next === 'lab' || from === 'lab';
  if (!touchesLab) {
    killActiveMelt(stage);
    setBusy(false);
    setView(next);
    window.scrollTo(0, 0);
    return;
  }

  if (!stage) {
    setView(next);
    return;
  }

  // Interrupt any in-flight Lab melt so Work/wordmark clicks always land.
  killActiveMelt(stage);
  const melt = options.melt ?? runViewMelt;
  setBusy(true);
  melt({
    stage,
    next,
    from,
    setView,
    onSettled: () => setBusy(false),
  });
}
