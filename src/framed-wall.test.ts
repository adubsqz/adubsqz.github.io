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
  frameWallBox,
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
  it('defines three pixel-art rooms with many real watermarked manifest works per room', () => {
    expect(LOFT_ROOM_ORDER).toEqual(['blue-living', 'two-story-loft', 'yellow-chair']);
    expect(DEFAULT_ROOM_ID).toBe('blue-living');
    expect(FRAMED_WORKS.length).toBeGreaterThanOrEqual(21);
    expect(LOFT_WALL_PPI).toBeGreaterThanOrEqual(8);

    const manifestPaths = collectManifestPaths();
    for (const roomId of LOFT_ROOM_ORDER) {
      const works = worksForRoom(roomId);
      expect(works.length).toBeGreaterThanOrEqual(7);
      expect(LOFT_ROOMS[roomId].backdropSrc).toMatch(
        /^\/loft\/room-(blue-living|two-story-loft|yellow-chair)\.jpg$/,
      );
      expect(defaultHighlightedWorkId(roomId)).toBe(works[0].id);
      expect(works.map((w) => w.slotIndex)).toEqual(works.map((_, index) => index + 1));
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

  it('keeps hung frames from overlapping each other or room furniture and lights', () => {
    type KeepOut = { left: number; top: number; right: number; bottom: number };
    const keepOuts: Record<string, readonly KeepOut[]> = {
      'blue-living': [
        { left: 0, top: 0, right: 16, bottom: 100 },
        { left: 44, top: 0, right: 56, bottom: 24 },
        { left: 14, top: 48, right: 25, bottom: 80 },
        { left: 28, top: 54, right: 69, bottom: 82 },
        { left: 86, top: 22, right: 100, bottom: 90 },
      ],
      'two-story-loft': [
        { left: 48, top: 16, right: 62, bottom: 40 },
        { left: 63, top: 4, right: 81, bottom: 40 },
        { left: 76, top: 16, right: 88, bottom: 44 },
        { left: 8, top: 39, right: 78, bottom: 47 },
        { left: 23, top: 63, right: 61, bottom: 90 },
        { left: 73, top: 42, right: 100, bottom: 100 },
      ],
      'yellow-chair': [
        { left: 12, top: 18, right: 25, bottom: 86 },
        { left: 3, top: 42, right: 26, bottom: 90 },
        { left: 27, top: 39, right: 53, bottom: 90 },
        { left: 54, top: 36.2, right: 77, bottom: 82 },
        { left: 77.5, top: 30, right: 98, bottom: 90 },
      ],
    };

    const overlaps = (
      a: { left: number; top: number; right: number; bottom: number },
      b: { left: number; top: number; right: number; bottom: number },
    ) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

    for (const roomId of LOFT_ROOM_ORDER) {
      const works = worksForRoom(roomId);
      const boxes = works.map((work) => {
        const box = frameWallBox(work);
        return {
          id: work.id,
          left: box.leftPercent,
          top: box.topPercent,
          right: box.rightPercent,
          bottom: box.bottomPercent,
        };
      });

      for (let i = 0; i < boxes.length; i += 1) {
        const box = boxes[i];
        expect(box.left).toBeGreaterThanOrEqual(8);
        expect(box.right).toBeLessThanOrEqual(92);
        expect(box.top).toBeGreaterThanOrEqual(4);
        expect(box.bottom).toBeLessThanOrEqual(64);
        for (const keepOut of keepOuts[roomId]) {
          expect(overlaps(box, keepOut), `${box.id} overlaps furniture`).toBe(false);
        }
        for (let j = i + 1; j < boxes.length; j += 1) {
          expect(overlaps(box, boxes[j]), `${box.id} overlaps ${boxes[j].id}`).toBe(false);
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
    expect(frameFinishLabel('matte-black')).toBe('Matte Black');
    expect(frameFinishLabel('studio-white')).toBe('Studio White');
    expect(frameFinishLabel('acrylic')).toBe('Acrylic');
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

    const notes = buildWorkInquiryNotes(church, 'acrylic');
    expect(notes).toContain('Room: Two-Story Loft');
    expect(notes).toContain('Brick Gothic Church');
    expect(notes).toContain('Singular');
    expect(notes).toContain('12″ × 16″ (L × W)');
    expect(notes).toContain('Acrylic');
  });
});
