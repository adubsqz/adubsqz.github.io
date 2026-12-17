import { describe, expect, it } from 'vitest';
import { isProseShell, panelLabel, showsGalleryChrome } from './pageView';
import type { PageView } from './types';

describe('pageView helpers', () => {
  it('labels gallery, portfolio, and lab regions', () => {
    expect(panelLabel('gallery')).toBe('gallery');
    expect(panelLabel('portfolio')).toBe('portfolio');
    expect(panelLabel('lab')).toBe('lab');
    expect(panelLabel('about')).toBeUndefined();
  });

  it('returns the raw value from the exhaustive default when forced', () => {
    // Runtime only — TypeScript never widens PageView to this string.
    expect(panelLabel('mystery' as unknown as PageView)).toBe('mystery');
  });

  it('marks About and Lab as prose shells', () => {
    expect(isProseShell('about')).toBe(true);
    expect(isProseShell('lab')).toBe(true);
    expect(isProseShell('gallery')).toBe(false);
    expect(isProseShell('portfolio')).toBe(false);
  });

  it('shows gallery chrome only on Work and Portfolio', () => {
    expect(showsGalleryChrome('gallery')).toBe(true);
    expect(showsGalleryChrome('portfolio')).toBe(true);
    expect(showsGalleryChrome('about')).toBe(false);
    expect(showsGalleryChrome('lab')).toBe(false);
  });
});
