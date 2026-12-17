import { afterEach, describe, expect, it, vi } from 'vitest';
import gsap from 'gsap';
import { killActiveMelt, requestViewChange, resolveMeltDurations, runViewMelt } from './labMelt';

afterEach(() => {
  killActiveMelt();
  gsap.globalTimeline.clear();
  vi.restoreAllMocks();
});

describe('resolveMeltDurations', () => {
  it('is instant under Vitest mode', () => {
    expect(resolveMeltDurations({ mode: 'test' })).toEqual({ out: 0, in: 0 });
  });

  it('is instant when the user prefers reduced motion', () => {
    const matchMedia = vi.fn().mockReturnValue({ matches: true });
    expect(resolveMeltDurations({ mode: 'production', matchMedia })).toEqual({ out: 0, in: 0 });
    expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
  });

  it('returns the melt timings when motion is allowed', () => {
    const matchMedia = vi.fn().mockReturnValue({ matches: false });
    expect(resolveMeltDurations({ mode: 'production', matchMedia })).toEqual({ out: 0.55, in: 0.7 });
  });

  it('reads window.matchMedia when no matcher is injected', () => {
    const spy = vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: false,
      media: '',
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    });
    expect(resolveMeltDurations({ mode: 'production' })).toEqual({ out: 0.55, in: 0.7 });
    expect(spy).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    spy.mockRestore();
  });
});

describe('runViewMelt', () => {
  it('swaps the view immediately under Vitest (no GSAP wait)', () => {
    const stage = document.createElement('div');
    const setView = vi.fn();
    const onSettled = vi.fn();

    const tl = runViewMelt({
      stage,
      next: 'lab',
      from: 'gallery',
      setView,
      onSettled,
    });

    expect(tl).toBeNull();
    expect(setView).toHaveBeenCalledWith('lab');
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it('melts into Lab with the droop timeline', () => {
    const stage = document.createElement('div');
    document.body.appendChild(stage);
    const setView = vi.fn();
    const onSettled = vi.fn();

    const tl = runViewMelt({
      stage,
      next: 'lab',
      from: 'gallery',
      setView,
      onSettled,
      durations: { out: 0.2, in: 0.2 },
    });

    expect(tl).not.toBeNull();
    tl!.progress(1);
    expect(setView).toHaveBeenCalledWith('lab');
    expect(onSettled).toHaveBeenCalledTimes(1);
    stage.remove();
  });

  it('solidifies out of Lab with the reverse timeline', () => {
    const stage = document.createElement('div');
    document.body.appendChild(stage);
    const setView = vi.fn();
    const onSettled = vi.fn();

    const tl = runViewMelt({
      stage,
      next: 'gallery',
      from: 'lab',
      setView,
      onSettled,
      durations: { out: 0.2, in: 0.2 },
    });

    expect(tl).not.toBeNull();
    tl!.progress(1);
    expect(setView).toHaveBeenCalledWith('gallery');
    expect(onSettled).toHaveBeenCalledTimes(1);
    stage.remove();
  });

  it('uses a short crossfade between non-Lab views', () => {
    const stage = document.createElement('div');
    document.body.appendChild(stage);
    const setView = vi.fn();
    const onSettled = vi.fn();

    const tl = runViewMelt({
      stage,
      next: 'about',
      from: 'portfolio',
      setView,
      onSettled,
      durations: { out: 0.4, in: 0.4 },
    });

    expect(tl).not.toBeNull();
    tl!.progress(1);
    expect(setView).toHaveBeenCalledWith('about');
    expect(onSettled).toHaveBeenCalledTimes(1);
    stage.remove();
  });
});

describe('requestViewChange', () => {
  it('no-ops when the destination matches the current view', () => {
    const setView = vi.fn();
    const setBusy = vi.fn();
    requestViewChange({
      stage: document.createElement('div'),
      next: 'lab',
      from: 'lab',
      busy: false,
      setView,
      setBusy,
    });
    expect(setView).not.toHaveBeenCalled();
    expect(setBusy).not.toHaveBeenCalled();
  });

  it('interrupts a busy melt when navigating elsewhere', () => {
    const stage = document.createElement('div');
    document.body.appendChild(stage);
    const setView = vi.fn();
    const setBusy = vi.fn();

    const first = runViewMelt({
      stage,
      next: 'lab',
      from: 'gallery',
      setView,
      durations: { out: 0.4, in: 0.4 },
    });
    expect(first).not.toBeNull();

    let leaving: gsap.core.Timeline | null = null;
    requestViewChange({
      stage,
      next: 'gallery',
      from: 'lab',
      busy: true,
      setView,
      setBusy,
      melt: (opts) => {
        leaving = runViewMelt({
          ...opts,
          durations: { out: 0.1, in: 0.1 },
        });
        return leaving;
      },
    });

    expect(setBusy).toHaveBeenCalledWith(true);
    expect(leaving).not.toBeNull();
    leaving!.progress(1);
    expect(setView).toHaveBeenCalledWith('gallery');
    expect(setBusy).toHaveBeenCalledWith(false);
    stage.remove();
  });

  it('swaps immediately when the stage node is missing', () => {
    const setView = vi.fn();
    const setBusy = vi.fn();
    requestViewChange({
      stage: null,
      next: 'lab',
      from: 'gallery',
      busy: false,
      setView,
      setBusy,
    });
    expect(setView).toHaveBeenCalledWith('lab');
    expect(setBusy).not.toHaveBeenCalled();
  });

  it('runs melt and clears busy on settle when entering Lab', () => {
    const setView = vi.fn();
    const setBusy = vi.fn();
    const melt = vi.fn(({ onSettled }: { onSettled?: () => void }) => {
      onSettled?.();
      return null;
    });

    requestViewChange({
      stage: document.createElement('div'),
      next: 'lab',
      from: 'gallery',
      busy: false,
      setView,
      setBusy,
      melt: melt as typeof runViewMelt,
    });

    expect(setBusy).toHaveBeenCalledWith(true);
    expect(melt).toHaveBeenCalled();
    expect(setBusy).toHaveBeenCalledWith(false);
  });

  it('skips melt for Work ↔ Portfolio ↔ About', () => {
    const setView = vi.fn();
    const setBusy = vi.fn();
    const melt = vi.fn();

    requestViewChange({
      stage: document.createElement('div'),
      next: 'about',
      from: 'portfolio',
      busy: false,
      setView,
      setBusy,
      melt: melt as typeof runViewMelt,
    });

    expect(setView).toHaveBeenCalledWith('about');
    expect(setBusy).toHaveBeenCalledWith(false);
    expect(melt).not.toHaveBeenCalled();
  });
});
