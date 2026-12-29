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
  it('defines four interconnected rooms with 3-5 real watermarked manifest works per room', () => {
    expect(LOFT_ROOM_ORDER).toEqual(['living', 'gallery', 'bedroom', 'reading']);
    expect(DEFAULT_ROOM_ID).toBe('living');
    expect(FRAMED_WORKS).toHaveLength(16);

    const manifestPaths = collectManifestPaths();
    for (const roomId of LOFT_ROOM_ORDER) {
      const works = worksForRoom(roomId);
      expect(works.length).toBeGreaterThanOrEqual(3);
      expect(works.length).toBeLessThanOrEqual(5);
      expect(works.map((w) => w.wall)).toEqual(['left', 'center-left', 'center-right', 'right']);
      expect(LOFT_ROOMS[roomId].backdropSrc).toMatch(
        /^\/loft\/room-(living|gallery|bedroom|reading)\.jpg$/,
      );
      for (const work of works) {
        expect(work.plates.length).toBeGreaterThanOrEqual(1);
        for (const plate of work.plates) {
          expect(manifestPaths.has(plate.manifestPath)).toBe(true);
          expect(stillLifeAssetUrl(plate.manifestPath)).toMatch(
            /^\/photos\/still-life\/.+\.(jpe?g|png|webp)$/i,
          );
        }
      }
    }

    const triptych = FRAMED_WORKS.find((w) => w.format === 'triptych');
    expect(triptych?.plates).toHaveLength(3);
    const mosaic = FRAMED_WORKS.find((w) => w.format === 'mosaic');
    expect(mosaic?.isPlaceholderOriginal).toBe(true);
  });

  it('derives wall pixel sizes mathematically from physical inches and consistent PPI', () => {
    const galleryWorks = worksForRoom('gallery');
    const singular = framePixelSize(galleryWorks[0]);
    const triptych = framePixelSize(galleryWorks[2]);
    const mosaic = framePixelSize(galleryWorks[3]);

    expect(singular).toEqual({
      widthPx: Math.round(galleryWorks[0].widthInches * LOFT_WALL_PPI),
      heightPx: Math.round(galleryWorks[0].heightInches * LOFT_WALL_PPI),
    });
    expect(triptych.heightPx).toBeGreaterThan(singular.heightPx);
    expect(mosaic.widthPx).toBeGreaterThan(singular.widthPx);
    expect(framePixelSize({ widthInches: 10, heightInches: 20 }, 10)).toEqual({
      widthPx: 100,
      heightPx: 200,
    });
  });

  it('computes honest Room Scale percentage geometry anchored to the 84-inch home sofa', () => {
    const galleryWorks = worksForRoom('gallery');
    const singularBox = roomScaleBox(galleryWorks[0]);
    const triptychBox = roomScaleBox(galleryWorks[2]);

    const expectedSingularWidthPct = Number(
      ((galleryWorks[0].widthInches / ROOM_SOFA_WIDTH_INCHES) * ROOM_SOFA_WIDTH_PERCENT).toFixed(2),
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

  it('formats room names, walls, dimensions, labels, inquiry photo, and pre-filled notes cleanly', () => {
    const loam = FRAMED_WORKS.find((w) => w.id === 'loam-stone-relief')!;
    const triptych = FRAMED_WORKS.find((w) => w.id === 'azure-study-triptych')!;

    expect(formatDimensionsInches(loam)).toBe('16″ × 20″ (L × W)');
    expect(roomLabel('living')).toBe('Living Room');
    expect(roomLabel('gallery')).toBe('Gallery');
    expect(roomLabel('bedroom')).toBe('Bedroom');
    expect(roomLabel('reading')).toBe('Reading Room');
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
    expect(loftWallLabel('left')).toBe('Back Wall · Far Left');
    expect(loftWallLabel('center-left')).toBe('Back Wall · Left');
    expect(loftWallLabel('center-right')).toBe('Back Wall · Right');
    expect(loftWallLabel('right')).toBe('Back Wall · Far Right');

    const photo = toInquiryPhoto(loam);
    expect(photo.id).toBe('loam-stone-relief');
    expect(photo.src).toBe('/photos/still-life/bw/30570009-loam.JPG');
    expect(photo.masterWidth).toBe(6305);

    const notes = buildWorkInquiryNotes(triptych, 'gold');
    expect(notes).toContain('Room: Gallery');
    expect(notes).toContain('Azure Study — Blue Triptych');
    expect(notes).toContain('Triptych');
    expect(notes).toContain('30″ × 12″ (L × W)');
    expect(notes).toContain('Gold');
  });
});
