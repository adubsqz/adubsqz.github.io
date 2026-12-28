import type { Photo } from './types';

export type FramedFormat = 'singular' | 'triptych' | 'mosaic';
export type FrameFinish = 'oak' | 'matte-black' | 'gold';
export type LoftWall = 'left' | 'center' | 'right';
export type LightingMood = 'morning' | 'golden-hour' | 'evening';
export type LightingPreference = 'auto' | LightingMood;

export interface FramedPlate {
  /** Relative path under `public/photos/still-life/` (must exist in `src/gallery-manifest.json`). */
  manifestPath: string;
  alt: string;
  masterWidth?: number;
  masterHeight?: number;
}

export interface FramedWork {
  id: string;
  slotIndex: 1 | 2 | 3;
  title: string;
  subtitle: string;
  format: FramedFormat;
  wall: LoftWall;
  /** Physical outer framed width in inches — drives wall & Room Scale sizing mathematically. */
  widthInches: number;
  /** Physical outer framed height in inches — drives wall & Room Scale sizing mathematically. */
  heightInches: number;
  /** Archival mat inset in inches (0 for full-bleed framed works). */
  matInches: number;
  /** Real original photographs published in `/public/photos/still-life/`. */
  plates: readonly FramedPlate[];
  /**
   * Optional external marketplace listing URL (e.g. Etsy) for "Buy now".
   * Leave undefined to fall back to the print quote inquiry modal (no on-site checkout).
   */
  buyUrl?: string;
  /** Marks a slot using a real published original until the final dedicated scan is added. */
  isPlaceholderOriginal?: boolean;
  placeholderNote?: string;
}

export interface PixelDimensions {
  widthPx: number;
  heightPx: number;
}

export interface RoomScaleBox {
  widthPercent: number;
  heightPercent: number;
  /** Top offset (%) positioning the frame cleanly above the 84" sofa backrest. */
  topPercent: number;
}

const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
const stillLifeBase = `${base.endsWith('/') ? base.slice(0, -1) : base}/photos/still-life`;
const publicBase = base.endsWith('/') ? base.slice(0, -1) : base;

/** Logical coordinate system for the 16:9 HD-2D industrial loft stage. */
export const LOFT_STAGE_WIDTH = 1200;
export const LOFT_STAGE_HEIGHT = 675;

/** Reference heights/widths in inches anchoring honest physical proportions. */
export const HUMAN_SPRITE_HEIGHT_INCHES = 68;
export const ROOM_SOFA_WIDTH_INCHES = 84;
/** Measured span of the 3-seat sofa in `public/loft/room-scale-sofa.jpg` (% of 16:9 stage width). */
export const ROOM_SOFA_WIDTH_PERCENT = 64.2;
export const ROOM_STAGE_ASPECT_RATIO = 16 / 9;
/** Top edge of the sofa backrest in `public/loft/room-scale-sofa.jpg` (% of stage height). */
export const ROOM_SOFA_TOP_PERCENT = 44.5;

/**
 * Consistent pixels-per-inch scale for framed works hung inside the 1200x675 loft stage.
 * Anchored against the ~108px foreground trainer sprite (68" human height ≈ 1.6 px/in on floor,
 * gallery walls elevated at 6.4 px/in so all three prints remain legible and strictly proportional
 * to one another by their physical inch measurements).
 */
export const LOFT_WALL_PPI = 5.8;

export const LOFT_BACKDROP_SRC = `${publicBase}/loft/industrial-loft-horseshoe.jpg`;
export const ROOM_SOFA_BACKDROP_SRC = `${publicBase}/loft/room-scale-sofa.jpg`;

export const FRAME_FINISHES: readonly FrameFinish[] = ['oak', 'matte-black', 'gold'];
export const LIGHTING_PREFERENCES: readonly LightingPreference[] = [
  'auto',
  'morning',
  'golden-hour',
  'evening',
];

function assertNever(value: never): never {
  throw new Error(`Unexpected variant: ${String(value)}`);
}

export function stillLifeAssetUrl(manifestPath: string): string {
  const clean = manifestPath.trim().replace(/^\/+/, '');
  return `${stillLifeBase}/${clean}`;
}

/**
 * Three curated framed works for the Work page HD-2D industrial loft.
 *
 * HOW TO UPDATE ONCE EXACT MEASUREMENTS OR THE MOSAIC SCAN ARRIVE:
 * 1. Exact dimensions: edit `widthInches` and `heightInches` on any piece below. Both the
 *    3-wall loft hanging size and the 84" sofa Room Scale preview update mathematically.
 * 2. Mosaic original: import the real church mosaic scan into `public/photos/still-life/`
 *    and `src/gallery-manifest.json`, replace `plates[0].manifestPath` on `gothic-spire-mosaic`,
 *    update its `widthInches`/`heightInches`, and remove `isPlaceholderOriginal`/`placeholderNote`.
 * 3. External checkout (e.g. Etsy): set `buyUrl: 'https://www.etsy.com/listing/...'` on any piece.
 *    When omitted, "Buy now" opens the existing print quote inquiry modal instead.
 */
export const FRAMED_WORKS: readonly [FramedWork, FramedWork, FramedWork] = [
  {
    id: 'loam-stone-relief',
    slotIndex: 1,
    title: 'Loam — Stone Relief',
    subtitle: 'Carved twin-owl architectural study on archival cotton rag.',
    format: 'singular',
    wall: 'left',
    widthInches: 20,
    heightInches: 16,
    matInches: 2.25,
    plates: [
      {
        manifestPath: 'bw/30570009-loam.JPG',
        alt: 'Black-and-white architectural stone relief study (Loam)',
        masterWidth: 6305,
        masterHeight: 4181,
      },
    ],
  },
  {
    id: 'azure-study-triptych',
    slotIndex: 2,
    title: 'Azure Study — Blue Triptych',
    subtitle: 'Three-plate blue horizon sequence in a triple-window archival mat.',
    format: 'triptych',
    wall: 'center',
    widthInches: 12,
    heightInches: 30,
    matInches: 1.5,
    plates: [
      {
        manifestPath: 'color/hospitalwindows.jpg',
        alt: 'Reflective blue modernist architectural windows',
        masterWidth: 5712,
        masterHeight: 4284,
      },
      {
        manifestPath: 'color/lone-walker-beach.jpg',
        alt: 'Lone figure walking across a pale blue shoreline',
      },
      {
        manifestPath: 'color/manhattan-east-river.jpg',
        alt: 'Manhattan skyline across blue East River water',
      },
    ],
  },
  {
    id: 'gothic-spire-mosaic',
    slotIndex: 3,
    title: 'Brick Gothic Church — Mosaic Slot',
    subtitle: 'Warm brick Gothic facade study (mosaic original slot).',
    format: 'mosaic',
    wall: 'right',
    widthInches: 24,
    heightInches: 18,
    matInches: 0,
    isPlaceholderOriginal: true,
    placeholderNote:
      'Currently showing the original brick-gothic-church.jpg scan. Swap in the dedicated mosaic scan and exact measured inches in src/framed-wall.ts.',
    plates: [
      {
        manifestPath: 'color/brick-gothic-church.jpg',
        alt: 'Brick Gothic church spires and sunlit tracery',
        masterWidth: 6774,
        masterHeight: 4492,
      },
    ],
  },
];

/** Converts physical outer inches to pixels at a consistent pixels-per-inch ratio. */
export function framePixelSize(
  work: Pick<FramedWork, 'widthInches' | 'heightInches'>,
  ppi: number = LOFT_WALL_PPI,
): PixelDimensions {
  return {
    widthPx: Math.round(work.widthInches * ppi),
    heightPx: Math.round(work.heightInches * ppi),
  };
}

/**
 * Computes the exact percentage width, height, and vertical placement of a framed work
 * hung above the 84-inch sofa in `public/loft/room-scale-sofa.jpg`.
 */
export function roomScaleBox(
  work: Pick<FramedWork, 'widthInches' | 'heightInches'>,
): RoomScaleBox {
  const pctPerInchX = ROOM_SOFA_WIDTH_PERCENT / ROOM_SOFA_WIDTH_INCHES;
  const pctPerInchY = pctPerInchX * ROOM_STAGE_ASPECT_RATIO;
  const widthPercent = Number((work.widthInches * pctPerInchX).toFixed(2));
  const heightPercent = Number((work.heightInches * pctPerInchY).toFixed(2));
  // Hang with ~7 inches of visual breathing room above the sofa backrest, clamped above ceiling edge.
  const clearancePercent = 4.2;
  const idealTop = ROOM_SOFA_TOP_PERCENT - clearancePercent - heightPercent;
  const topPercent = Number(Math.max(2.5, idealTop).toFixed(2));
  return { widthPercent, heightPercent, topPercent };
}

/** Formats physical Length x Width in inches for display. */
export function formatDimensionsInches(
  work: Pick<FramedWork, 'widthInches' | 'heightInches'>,
): string {
  return `${work.heightInches}″ × ${work.widthInches}″ (L × W)`;
}

/** Resolves the loft window lighting mood from the visitor's local wall-clock hour. */
export function resolveLightingFromDate(now: Date): LightingMood {
  const hour = now.getHours() + now.getMinutes() / 60;
  if (hour >= 5 && hour < 15) return 'morning';
  if (hour >= 15 && hour < 19.5) return 'golden-hour';
  return 'evening';
}

/** Resolves the active lighting mood from either `auto` (local clock) or a manual preview toggle. */
export function resolveActiveLighting(
  preference: LightingPreference,
  now: Date,
): LightingMood {
  switch (preference) {
    case 'auto':
      return resolveLightingFromDate(now);
    case 'morning':
      return 'morning';
    case 'golden-hour':
      return 'golden-hour';
    case 'evening':
      return 'evening';
    default:
      return assertNever(preference);
  }
}

export function lightingMoodLabel(mood: LightingMood): string {
  switch (mood) {
    case 'morning':
      return 'Morning';
    case 'golden-hour':
      return 'Golden Hour';
    case 'evening':
      return 'Evening';
    default:
      return assertNever(mood);
  }
}

export function lightingPreferenceLabel(pref: LightingPreference): string {
  switch (pref) {
    case 'auto':
      return 'Auto';
    case 'morning':
      return 'Morning';
    case 'golden-hour':
      return 'Golden Hour';
    case 'evening':
      return 'Evening';
    default:
      return assertNever(pref);
  }
}

export function frameFinishLabel(finish: FrameFinish): string {
  switch (finish) {
    case 'oak':
      return 'Oak';
    case 'matte-black':
      return 'Matte Black';
    case 'gold':
      return 'Gold';
    default:
      return assertNever(finish);
  }
}

export function framedFormatLabel(format: FramedFormat): string {
  switch (format) {
    case 'singular':
      return 'Singular';
    case 'triptych':
      return 'Triptych';
    case 'mosaic':
      return 'Mosaic';
    default:
      return assertNever(format);
  }
}

export function loftWallLabel(wall: LoftWall): string {
  switch (wall) {
    case 'left':
      return 'Left Brick Wall';
    case 'center':
      return 'Center Concrete Wall';
    case 'right':
      return 'Right Brick Wall';
    default:
      return assertNever(wall);
  }
}

/** Builds a `Photo` object for `InquiryModal` from a framed work's primary original plate. */
export function toInquiryPhoto(work: FramedWork): Photo {
  const primary = work.plates[0];
  return {
    id: work.id,
    src: stillLifeAssetUrl(primary.manifestPath),
    alt: `${work.title} (${formatDimensionsInches(work)})`,
    ...(primary.masterWidth !== undefined ? { masterWidth: primary.masterWidth } : {}),
    ...(primary.masterHeight !== undefined ? { masterHeight: primary.masterHeight } : {}),
  };
}

/** Builds pre-filled inquiry notes including format, dimensions, and chosen frame finish. */
export function buildWorkInquiryNotes(work: FramedWork, finish: FrameFinish): string {
  return [
    `Framed work: ${work.title}`,
    `Format: ${framedFormatLabel(work.format)}`,
    `Physical size: ${formatDimensionsInches(work)}`,
    `Frame finish: ${frameFinishLabel(finish)}`,
  ].join('\n');
}
