import { describe, expect, it } from 'vitest';
import {
  FRAMED_WORKS,
  LOFT_WALL_PPI,
  ROOM_SOFA_WIDTH_INCHES,
  ROOM_SOFA_WIDTH_PERCENT,
  buildWorkInquiryNotes,
  formatDimensionsInches,
  frameFinishLabel,
  framePixelSize,
  framedFormatLabel,
  lightingMoodLabel,
  lightingPreferenceLabel,
  loftWallLabel,
  resolveActiveLighting,
  resolveLightingFromDate,
  roomScaleBox,
  stillLifeAssetUrl,
  toInquiryPhoto,
} from './framed-wall';

describe('framed-wall physical scale and lighting engine', () => {
  it('defines exactly three curated framed works (Singular, Triptych, Mosaic) on three horseshoe walls', () => {
    expect(FRAMED_WORKS).toHaveLength(3);
    expect(FRAMED_WORKS.map((w) => w.format)).toEqual(['singular', 'triptych', 'mosaic']);
    expect(FRAMED_WORKS.map((w) => w.wall)).toEqual(['left', 'center', 'right']);
    for (const work of FRAMED_WORKS) {
      expect(work.plates.length).toBeGreaterThanOrEqual(1);
      for (const plate of work.plates) {
        expect(stillLifeAssetUrl(plate.manifestPath)).toMatch(/^\/photos\/still-life\/.+\.(jpe?g|png|webp)$/i);
      }
    }
    expect(FRAMED_WORKS[1].plates).toHaveLength(3);
    expect(FRAMED_WORKS[2].isPlaceholderOriginal).toBe(true);
  });

  it('derives loft wall pixel sizes mathematically from physical inches and consistent PPI', () => {
    const singular = framePixelSize(FRAMED_WORKS[0]);
    const triptych = framePixelSize(FRAMED_WORKS[1]);
    const mosaic = framePixelSize(FRAMED_WORKS[2]);

    expect(singular).toEqual({
      widthPx: Math.round(FRAMED_WORKS[0].widthInches * LOFT_WALL_PPI),
      heightPx: Math.round(FRAMED_WORKS[0].heightInches * LOFT_WALL_PPI),
    });
    expect(triptych.heightPx).toBeGreaterThan(singular.heightPx);
    expect(mosaic.widthPx).toBeGreaterThan(singular.widthPx);
    expect(framePixelSize({ widthInches: 10, heightInches: 20 }, 10)).toEqual({
      widthPx: 100,
      heightPx: 200,
    });
  });

  it('computes honest Room Scale percentage geometry anchored to the 84-inch home sofa', () => {
    const singularBox = roomScaleBox(FRAMED_WORKS[0]);
    const triptychBox = roomScaleBox(FRAMED_WORKS[1]);

    const expectedSingularWidthPct = Number(
      ((FRAMED_WORKS[0].widthInches / ROOM_SOFA_WIDTH_INCHES) * ROOM_SOFA_WIDTH_PERCENT).toFixed(2),
    );
    expect(singularBox.widthPercent).toBe(expectedSingularWidthPct);
    expect(triptychBox.heightPercent).toBeGreaterThan(singularBox.heightPercent);
    expect(triptychBox.topPercent).toBeGreaterThanOrEqual(2.5);
  });

  it('resolves local time-of-day window lighting accurately and respects manual overrides', () => {
    expect(resolveLightingFromDate(new Date(2026, 6, 1, 9, 30))).toBe('morning');
    expect(resolveLightingFromDate(new Date(2026, 6, 1, 14, 59))).toBe('morning');
    expect(resolveLightingFromDate(new Date(2026, 6, 1, 17, 15))).toBe('golden-hour');
    expect(resolveLightingFromDate(new Date(2026, 6, 1, 19, 29))).toBe('golden-hour');
    expect(resolveLightingFromDate(new Date(2026, 6, 1, 21, 0))).toBe('evening');
    expect(resolveLightingFromDate(new Date(2026, 6, 1, 2, 30))).toBe('evening');

    const eveningClock = new Date(2026, 6, 1, 22, 0);
    expect(resolveActiveLighting('auto', eveningClock)).toBe('evening');
    expect(resolveActiveLighting('morning', eveningClock)).toBe('morning');
    expect(resolveActiveLighting('golden-hour', eveningClock)).toBe('golden-hour');
    expect(resolveActiveLighting('evening', new Date(2026, 6, 1, 10, 0))).toBe('evening');
  });

  it('formats dimensions, labels, inquiry photo, and pre-filled inquiry notes cleanly', () => {
    expect(formatDimensionsInches(FRAMED_WORKS[0])).toBe('16″ × 20″ (L × W)');
    expect(lightingMoodLabel('morning')).toBe('Morning');
    expect(lightingMoodLabel('golden-hour')).toBe('Golden Hour');
    expect(lightingMoodLabel('evening')).toBe('Evening');
    expect(lightingPreferenceLabel('auto')).toBe('Auto');
    expect(lightingPreferenceLabel('morning')).toBe('Morning');
    expect(lightingPreferenceLabel('golden-hour')).toBe('Golden Hour');
    expect(lightingPreferenceLabel('evening')).toBe('Evening');
    expect(frameFinishLabel('oak')).toBe('Oak');
    expect(frameFinishLabel('matte-black')).toBe('Matte Black');
    expect(frameFinishLabel('gold')).toBe('Gold');
    expect(framedFormatLabel('singular')).toBe('Singular');
    expect(framedFormatLabel('triptych')).toBe('Triptych');
    expect(framedFormatLabel('mosaic')).toBe('Mosaic');
    expect(loftWallLabel('left')).toBe('Left Brick Wall');
    expect(loftWallLabel('center')).toBe('Center Concrete Wall');
    expect(loftWallLabel('right')).toBe('Right Brick Wall');

    const photo = toInquiryPhoto(FRAMED_WORKS[0]);
    expect(photo.id).toBe('loam-stone-relief');
    expect(photo.src).toBe('/photos/still-life/bw/30570009-loam.JPG');
    expect(photo.masterWidth).toBe(6305);

    const notes = buildWorkInquiryNotes(FRAMED_WORKS[1], 'gold');
    expect(notes).toContain('Azure Study — Blue Triptych');
    expect(notes).toContain('Triptych');
    expect(notes).toContain('30″ × 12″ (L × W)');
    expect(notes).toContain('Gold');
  });
});
