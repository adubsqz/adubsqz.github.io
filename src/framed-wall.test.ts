import { describe, expect, it } from 'vitest';
import galleryManifest from './gallery-manifest.json';
import {
  DEFAULT_ROOM_ID,
  FRAMED_WORKS,
  LOFT_ROOMS,
  LOFT_ROOM_ORDER,
  LOFT_WALL_PPI,
  ROOM_SOFA_WIDTH_INCHES,
  ROOM_SOFA_WIDTH_PERCENT,
  buildWorkInquiryNotes,
  defaultHighlightedWorkId,
  formatDimensionsInches,
  frameFinishLabel,
  framePixelSize,
  framedFormatLabel,
  lightingMoodLabel,
  lightingPreferenceLabel,
  loftWallLabel,
  resolveActiveLighting,
  resolveLightingFromDate,
  roomLabel,
  roomScaleBox,
  stillLifeAssetUrl,
  toInquiryPhoto,
  worksForRoom,
} from './framed-wall';

function collectManifestPaths(): Set<string> {
  const paths = new Set<string>();
  const buckets = [
    galleryManifest.bw,
    galleryManifest.color,
    galleryManifest.redscale,
    galleryManifest.people,
    galleryManifest.shooks_run,
  ];
  for (const bucket of buckets) {
    for (const entry of bucket) {
      paths.add(typeof entry === 'string' ? entry : entry.path);
    }
  }
  return paths;
}

describe('framed-wall multi-room catalog, physical scale, and lighting engine', () => {
  it('defines three pixel-art rooms with 3-5 real watermarked manifest works per room', () => {
    expect(LOFT_ROOM_ORDER).toEqual(['blue-living', 'two-story-loft', 'yellow-chair']);
    expect(DEFAULT_ROOM_ID).toBe('blue-living');
    expect(FRAMED_WORKS).toHaveLength(12);

    const manifestPaths = collectManifestPaths();
    for (const roomId of LOFT_ROOM_ORDER) {
      const works = worksForRoom(roomId);
      expect(works.length).toBeGreaterThanOrEqual(3);
      expect(works.length).toBeLessThanOrEqual(5);
      expect(works.map((w) => w.wall)).toEqual(['left', 'center-left', 'center-right', 'right']);
      expect(LOFT_ROOMS[roomId].backdropSrc).toMatch(
        /^\/loft\/room-(blue-living|two-story-loft|yellow-chair)\.jpg$/,
      );
      expect(defaultHighlightedWorkId(roomId)).toBe(works[0].id);
      for (const work of works) {
        expect(work.plates.length).toBeGreaterThanOrEqual(1);
        expect(work.hangLeftPercent).toBeGreaterThan(8);
        expect(work.hangLeftPercent).toBeLessThan(92);
        expect(work.hangTopPercent).toBeGreaterThan(8);
        expect(work.hangTopPercent).toBeLessThan(70);
        for (const plate of work.plates) {
          expect(manifestPaths.has(plate.manifestPath)).toBe(true);
          expect(stillLifeAssetUrl(plate.manifestPath)).toMatch(
            /^\/photos\/still-life\/.+\.(jpe?g|png|webp)$/i,
          );
        }
      }
    }
  });

  it('derives wall pixel sizes mathematically from physical inches and consistent PPI', () => {
    const loftWorks = worksForRoom('two-story-loft');
    const singular = framePixelSize(loftWorks[0]);
    const church = framePixelSize(loftWorks[1]);

    expect(singular).toEqual({
      widthPx: Math.round(loftWorks[0].widthInches * LOFT_WALL_PPI),
      heightPx: Math.round(loftWorks[0].heightInches * LOFT_WALL_PPI),
    });
    expect(church.widthPx).toBeGreaterThan(0);
    expect(framePixelSize({ widthInches: 10, heightInches: 20 }, 10)).toEqual({
      widthPx: 100,
      heightPx: 200,
    });
  });

  it('computes honest Room Scale percentage geometry anchored to the 84-inch home sofa', () => {
    const loftWorks = worksForRoom('two-story-loft');
    const singularBox = roomScaleBox(loftWorks[0]);
    const tallerBox = roomScaleBox(worksForRoom('blue-living')[0]);

    const expectedSingularWidthPct = Number(
      ((loftWorks[0].widthInches / ROOM_SOFA_WIDTH_INCHES) * ROOM_SOFA_WIDTH_PERCENT).toFixed(2),
    );
    expect(singularBox.widthPercent).toBe(expectedSingularWidthPct);
    expect(tallerBox.heightPercent).toBeGreaterThan(singularBox.heightPercent);
    expect(tallerBox.topPercent).toBeGreaterThanOrEqual(2.5);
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

  it('formats room names, walls, dimensions, labels, inquiry photo, and pre-filled notes cleanly', () => {
    const mint = FRAMED_WORKS.find((w) => w.id === 'blue-creekside-mint')!;
    const church = FRAMED_WORKS.find((w) => w.id === 'loft-gothic-church')!;

    expect(formatDimensionsInches(mint)).toBe('18″ × 14″ (L × W)');
    expect(roomLabel('blue-living')).toBe('Blue Living Room');
    expect(roomLabel('two-story-loft')).toBe('Two-Story Loft');
    expect(roomLabel('yellow-chair')).toBe('Yellow Chair Room');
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
    expect(loftWallLabel('left')).toBe('Wall · Left');
    expect(loftWallLabel('center-left')).toBe('Wall · Center Left');
    expect(loftWallLabel('center-right')).toBe('Wall · Center Right');
    expect(loftWallLabel('right')).toBe('Wall · Right');

    const photo = toInquiryPhoto(mint);
    expect(photo.id).toBe('blue-creekside-mint');
    expect(photo.src).toBe('/photos/still-life/color/creekside-mint-building.jpg');

    const notes = buildWorkInquiryNotes(church, 'gold');
    expect(notes).toContain('Room: Two-Story Loft');
    expect(notes).toContain('Brick Gothic Church');
    expect(notes).toContain('Singular');
    expect(notes).toContain('14″ × 18″ (L × W)');
    expect(notes).toContain('Gold');
  });
});
