import { describe, expect, it } from 'vitest';
import galleryManifest from './gallery-manifest.json';
import {
  DEFAULT_ROOM_ID,
  FRAMED_WORKS,
  FRAME_FINISHES,
  LOFT_ROOMS,
  LOFT_ROOM_ORDER,
  LOFT_WALL_PPI,
  LOFT_WALL_PPI_BY_ROOM,
  ROOM_SOFA_WIDTH_INCHES,
  ROOM_SOFA_WIDTH_PERCENT,
  buildWorkInquiryNotes,
  defaultHighlightedWorkId,
  formatDimensionsInches,
  frameFinishLabel,
  framePixelSize,
  frameWallBox,
  framedFormatLabel,
  loftWallLabel,
  roomLabel,
  roomScaleBox,
  stillLifeAssetUrl,
  toInquiryPhoto,
  wallPpiForRoom,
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

describe('framed-wall multi-room catalog and physical scale', () => {
  it('defines three pixel-art rooms with many real watermarked manifest works per room', () => {
    expect(LOFT_ROOM_ORDER).toEqual(['blue-living', 'two-story-loft', 'yellow-chair']);
    expect(DEFAULT_ROOM_ID).toBe('blue-living');
    expect(FRAMED_WORKS.length).toBeGreaterThanOrEqual(21);
    expect(LOFT_WALL_PPI).toBeGreaterThanOrEqual(10);
    expect(LOFT_WALL_PPI_BY_ROOM['blue-living']).toBeGreaterThanOrEqual(10);
    expect(LOFT_WALL_PPI_BY_ROOM['two-story-loft']).toBeGreaterThanOrEqual(9);
    expect(LOFT_WALL_PPI_BY_ROOM['yellow-chair']).toBeGreaterThanOrEqual(10);
    expect(FRAME_FINISHES).toEqual(['matte-black', 'studio-white']);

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

    expect(LOFT_ROOMS['yellow-chair'].backdropAlt).toMatch(/hi-fi/i);
    expect(LOFT_ROOMS['yellow-chair'].vibe).toMatch(/hi-fi/i);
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
        { left: 8, top: 39, right: 78, bottom: 46.5 },
        { left: 23, top: 66.5, right: 61, bottom: 90 },
        { left: 73, top: 42, right: 100, bottom: 100 },
      ],
      'yellow-chair': [
        { left: 12, top: 18, right: 26, bottom: 86 },
        { left: 3, top: 42, right: 27, bottom: 90 },
        { left: 27, top: 44, right: 52, bottom: 90 },
        { left: 50, top: 47, right: 94, bottom: 90 },
        { left: 90, top: 50, right: 100, bottom: 92 },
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
        expect(box.bottom).toBeLessThanOrEqual(66.2);
        for (const keepOut of keepOuts[roomId]) {
          expect(overlaps(box, keepOut), `${box.id} overlaps furniture`).toBe(false);
        }
        for (let j = i + 1; j < boxes.length; j += 1) {
          expect(overlaps(box, boxes[j]), `${box.id} overlaps ${boxes[j].id}`).toBe(false);
        }
      }
    }
  });

  it('derives wall pixel sizes mathematically from physical inches and room PPI', () => {
    const loftWorks = worksForRoom('two-story-loft');
    const yellowWorks = worksForRoom('yellow-chair');
    const singular = framePixelSize(loftWorks[0], wallPpiForRoom('two-story-loft'));
    const church = framePixelSize(loftWorks[1], wallPpiForRoom('two-story-loft'));

    expect(wallPpiForRoom('blue-living')).toBe(10);
    expect(wallPpiForRoom('two-story-loft')).toBe(9);
    expect(wallPpiForRoom('yellow-chair')).toBe(10);
    expect(singular).toEqual({
      widthPx: Math.round(loftWorks[0].widthInches * 9),
      heightPx: Math.round(loftWorks[0].heightInches * 9),
    });
    expect(church.widthPx).toBeGreaterThan(0);
    expect(framePixelSize(yellowWorks[0], wallPpiForRoom('yellow-chair'))).toEqual({
      widthPx: Math.round(yellowWorks[0].widthInches * 10),
      heightPx: Math.round(yellowWorks[0].heightInches * 10),
    });
    expect(framePixelSize({ widthInches: 10, heightInches: 20 }, 10)).toEqual({
      widthPx: 100,
      heightPx: 200,
    });
    expect(frameWallBox(loftWorks[0]).widthPercent).toBeGreaterThan(
      Number((((loftWorks[0].widthInches * 8) / 1200) * 100).toFixed(2)),
    );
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

  it('formats room names, walls, dimensions, labels, inquiry photo, and pre-filled notes cleanly', () => {
    const mint = FRAMED_WORKS.find((w) => w.id === 'blue-creekside-mint')!;
    const church = FRAMED_WORKS.find((w) => w.id === 'loft-gothic-church')!;

    expect(formatDimensionsInches(mint)).toBe('18″ × 14″ (L × W)');
    expect(roomLabel('blue-living')).toBe('Blue Living Room');
    expect(roomLabel('two-story-loft')).toBe('Two-Story Loft');
    expect(roomLabel('yellow-chair')).toBe('Yellow Chair Room');
    expect(frameFinishLabel('matte-black')).toBe('Matte Black');
    expect(frameFinishLabel('studio-white')).toBe('Studio White');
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

    const notes = buildWorkInquiryNotes(church, 'studio-white');
    expect(notes).toContain('Room: Two-Story Loft');
    expect(notes).toContain('Brick Gothic Church');
    expect(notes).toContain('Singular');
    expect(notes).toContain('12″ × 16″ (L × W)');
    expect(notes).toContain('Studio White');
  });
});
