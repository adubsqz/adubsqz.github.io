import type { Photo } from './types';

export type LoftRoomId = 'living' | 'gallery' | 'bedroom' | 'reading';
export type FramedFormat = 'singular' | 'triptych' | 'mosaic';
export type FrameFinish = 'oak' | 'matte-black' | 'gold';
export type LoftWall = 'left' | 'center-left' | 'center-right' | 'right';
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
  roomId: LoftRoomId;
  slotIndex: 1 | 2 | 3 | 4;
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

export interface WallSlotPlacement {
  leftPercent: number;
  topPercent: number;
}

export interface LoftRoomMeta {
  id: LoftRoomId;
  number: '01' | '02' | '03' | '04';
  name: string;
  shortName: string;
  districtTag: string;
  vibe: string;
  backdropSrc: string;
  backdropAlt: string;
  /** Straight-on back-wall hang positions for the four slots. */
  wallSlots: Record<LoftWall, WallSlotPlacement>;
  leftRoomId: LoftRoomId | null;
  rightRoomId: LoftRoomId | null;
  upRoomId: LoftRoomId | null;
  downRoomId: LoftRoomId | null;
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

/** Logical coordinate system for the 16:9 HD-2D room stage. */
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
 * Consistent pixels-per-inch scale for framed works hung inside the 1200x675 room stage.
 * Keeps framed works in each room strictly proportional to one another by physical inches
 * while leaving clean plaster breathing room above mid-century furniture.
 */
export const LOFT_WALL_PPI = 5.4;

export const DEFAULT_ROOM_ID: LoftRoomId = 'living';
export const LOFT_ROOM_ORDER: readonly LoftRoomId[] = ['living', 'gallery', 'bedroom', 'reading'];

export const LOFT_BACKDROP_SRC = `${publicBase}/loft/room-living.jpg`;
export const ROOM_SOFA_BACKDROP_SRC = `${publicBase}/loft/room-scale-sofa.jpg`;

const BACK_WALL_SLOTS: Record<LoftWall, WallSlotPlacement> = {
  // Hang high enough that the tall triptych clears the brass lamp shades.
  left: { leftPercent: 26.5, topPercent: 14 },
  'center-left': { leftPercent: 42.5, topPercent: 14 },
  'center-right': { leftPercent: 58.5, topPercent: 14 },
  right: { leftPercent: 74.5, topPercent: 14 },
};

export const LOFT_ROOMS: Record<LoftRoomId, LoftRoomMeta> = {
  living: {
    id: 'living',
    number: '01',
    name: 'Living Room',
    shortName: 'Living',
    districtTag: 'Listening Room · Sofa & Hi-Fi',
    vibe: 'Cream 84″ sofa, walnut tables, and a 1960s turntable, receiver, and floor speakers under calm home-scale studies.',
    backdropSrc: `${publicBase}/loft/room-living.jpg`,
    backdropAlt:
      'Straight-on mid-century living room with cream sofa, walnut coffee table, Technics-style turntable, receiver, and floor speakers',
    wallSlots: {
      left: { leftPercent: 22, topPercent: 16.5 },
      'center-left': { leftPercent: 40, topPercent: 16.5 },
      'center-right': { leftPercent: 58, topPercent: 16.5 },
      right: { leftPercent: 76.5, topPercent: 16.5 },
    },
    leftRoomId: null,
    rightRoomId: 'gallery',
    upRoomId: null,
    downRoomId: 'bedroom',
  },
  gallery: {
    id: 'gallery',
    number: '02',
    name: 'Gallery',
    shortName: 'Gallery',
    districtTag: 'Exhibition Room · Signature Works',
    vibe: 'Same eye-level plaster wall as the sofa room, hung with monochrome architecture, the blue triptych, and Gothic tracery.',
    backdropSrc: `${publicBase}/loft/room-gallery.jpg`,
    backdropAlt:
      'Straight-on mid-century gallery room with walnut bench, brass floor lamps, monstera, and a blank plaster wall',
    wallSlots: BACK_WALL_SLOTS,
    leftRoomId: 'living',
    rightRoomId: null,
    upRoomId: null,
    downRoomId: 'reading',
  },
  bedroom: {
    id: 'bedroom',
    number: '03',
    name: 'Bedroom',
    shortName: 'Bedroom',
    districtTag: 'Quiet Room · Dusk & Soft Frames',
    vibe: 'Low walnut platform bed, linen, and quieter dusk, botanical, and intimate frames.',
    backdropSrc: `${publicBase}/loft/room-bedroom.jpg`,
    backdropAlt:
      'Straight-on mid-century bedroom with walnut platform bed, linen bedding, teak nightstands, and a blank plaster wall',
    wallSlots: {
      left: { leftPercent: 23, topPercent: 15.5 },
      'center-left': { leftPercent: 40.5, topPercent: 15.5 },
      'center-right': { leftPercent: 58.5, topPercent: 15.5 },
      right: { leftPercent: 76, topPercent: 15.5 },
    },
    leftRoomId: null,
    rightRoomId: 'reading',
    upRoomId: 'living',
    downRoomId: null,
  },
  reading: {
    id: 'reading',
    number: '04',
    name: 'Reading Room',
    shortName: 'Reading',
    districtTag: 'Study · Still & Literary Frames',
    vibe: 'Walnut bookcase, teak lounge chair, and a smaller hi-fi under still, thoughtful photographs.',
    backdropSrc: `${publicBase}/loft/room-reading.jpg`,
    backdropAlt:
      'Straight-on mid-century reading room with walnut bookcase, lounge chair, compact turntable credenza, and a blank plaster wall',
    wallSlots: {
      left: { leftPercent: 38, topPercent: 16 },
      'center-left': { leftPercent: 52.5, topPercent: 16 },
      'center-right': { leftPercent: 67, topPercent: 16 },
      right: { leftPercent: 81.5, topPercent: 16 },
    },
    leftRoomId: 'bedroom',
    rightRoomId: null,
    upRoomId: 'gallery',
    downRoomId: null,
  },
};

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
 * Sixteen curated framed works spanning four interconnected mid-century rooms (4 per room).
 * Every plate uses an already-resized, ©-watermarked photograph from `src/gallery-manifest.json`.
 *
 * HOW TO UPDATE MEASUREMENTS OR EXTERNAL BUY LINKS:
 * 1. Exact dimensions: edit `widthInches` and `heightInches` on any piece below. Both the
 *    in-room wall hanging size and the 84" sofa Room Scale preview update mathematically.
 * 2. External checkout (e.g. Etsy): set `buyUrl: 'https://www.etsy.com/listing/...'` on any piece.
 *    When omitted, "Buy now" opens the existing print quote inquiry modal instead.
 */
export const FRAMED_WORKS: readonly FramedWork[] = [
  // ── 01 · LIVING ROOM (Calm home-scale color & architectural studies) ──────────────
  {
    id: 'living-creekside-mint',
    roomId: 'living',
    slotIndex: 1,
    title: 'Creekside Mint',
    subtitle: 'Sun-dappled mint timber facade framed by overhanging creek greenery.',
    format: 'singular',
    wall: 'left',
    widthInches: 14,
    heightInches: 20,
    matInches: 2,
    plates: [
      {
        manifestPath: 'color/creekside-mint-building.jpg',
        alt: 'Sunlit pastel mint building seen through lush overhanging green foliage',
      },
    ],
  },
  {
    id: 'living-driftwood-wash',
    roomId: 'living',
    slotIndex: 2,
    title: 'Driftwood in the Wash',
    subtitle: 'Quiet coastal mist and weathered driftwood along pale shoreline sand.',
    format: 'singular',
    wall: 'center-left',
    widthInches: 22,
    heightInches: 16,
    matInches: 2.25,
    plates: [
      {
        manifestPath: 'color/driftwood-in-the-wash.jpg',
        alt: 'Weathered driftwood resting in pale coastal shoreline wash beneath soft fog',
      },
    ],
  },
  {
    id: 'living-fog-beach-figures',
    roomId: 'living',
    slotIndex: 3,
    title: 'Fog Beach Figures',
    subtitle: 'Minimalist silhouettes drifting through pale morning ocean haze.',
    format: 'singular',
    wall: 'center-right',
    widthInches: 22,
    heightInches: 16,
    matInches: 2.25,
    plates: [
      {
        manifestPath: 'color/fog-beach-figures.jpg',
        alt: 'Distant figures walking along a misty pale beach horizon',
      },
    ],
  },
  {
    id: 'living-ka-water-tower',
    roomId: 'living',
    slotIndex: 4,
    title: 'Water Tower Through Leaves',
    subtitle: 'A neighborhood water tower framed by summer canopy and warm sky.',
    format: 'singular',
    wall: 'right',
    widthInches: 16,
    heightInches: 22,
    matInches: 2,
    plates: [
      {
        manifestPath: 'color/ka-water-tower.jpg',
        alt: 'Water tower rising through dense green foliage against a pale sky',
      },
    ],
  },

  // ── 02 · GALLERY (Signature monochrome architecture, Blue Triptych & Gothic Mosaic) ──
  {
    id: 'loam-stone-relief',
    roomId: 'gallery',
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
    id: 'gallery-east-river-pier',
    roomId: 'gallery',
    slotIndex: 2,
    title: 'East River Pier',
    subtitle: 'Quiet black-and-white waterfront pilings fading into overcast mist.',
    format: 'singular',
    wall: 'center-left',
    widthInches: 22,
    heightInches: 16,
    matInches: 2.25,
    plates: [
      {
        manifestPath: 'bw/000220500003-pier.jpg',
        alt: 'Minimalist black-and-white waterfront pier stretching into misty water',
        masterWidth: 6774,
        masterHeight: 4492,
      },
    ],
  },
  {
    id: 'azure-study-triptych',
    roomId: 'gallery',
    slotIndex: 3,
    title: 'Azure Study — Blue Triptych',
    subtitle: 'Three-plate blue horizon sequence in a triple-window archival mat.',
    format: 'triptych',
    wall: 'center-right',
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
    roomId: 'gallery',
    slotIndex: 4,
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

  // ── 03 · BEDROOM (Quieter dusk, botanical, and intimate frames) ─
  {
    id: 'bedroom-pool-dusk',
    roomId: 'bedroom',
    slotIndex: 1,
    title: 'Backyard Pool — Dusk',
    subtitle: 'Warm evening turquoise water settling under twilight pines.',
    format: 'singular',
    wall: 'left',
    widthInches: 20,
    heightInches: 16,
    matInches: 2,
    plates: [
      {
        manifestPath: 'color/backyard-pool-dusk.jpg',
        alt: 'Still backyard swimming pool glowing softly at dusk',
      },
    ],
  },
  {
    id: 'bedroom-ivy',
    roomId: 'bedroom',
    slotIndex: 2,
    title: 'Ivy',
    subtitle: 'A quiet overhead portrait in soft daylight and linen.',
    format: 'singular',
    wall: 'center-left',
    widthInches: 16,
    heightInches: 22,
    matInches: 2,
    plates: [
      {
        manifestPath: 'color/ivy.jpg',
        alt: 'Overhead portrait of a person with reddish hair resting on pale linen',
        masterWidth: 4492,
        masterHeight: 6774,
      },
    ],
  },
  {
    id: 'bedroom-railing-light',
    roomId: 'bedroom',
    slotIndex: 3,
    title: 'Railing Light Leak',
    subtitle: 'Warm interior slats and a violet light leak across a quiet landing.',
    format: 'singular',
    wall: 'center-right',
    widthInches: 22,
    heightInches: 16,
    matInches: 2,
    plates: [
      {
        manifestPath: 'color/railing-light-leak.jpg',
        alt: 'Interior railing and window blinds crossed by a violet film light leak',
      },
    ],
  },
  {
    id: 'bedroom-creeper-wall',
    roomId: 'bedroom',
    slotIndex: 4,
    title: 'Creeper Wall',
    subtitle: 'Ivy climbing a pale garden wall in late-afternoon green.',
    format: 'singular',
    wall: 'right',
    widthInches: 16,
    heightInches: 22,
    matInches: 2,
    plates: [
      {
        manifestPath: 'color/creeper-wall.jpg',
        alt: 'Green ivy spreading across a pale garden wall with leaf shadows',
      },
    ],
  },

  // ── 04 · READING ROOM (Thoughtful, still, literary-feeling frames) ─
  {
    id: 'reading-kiln-night',
    roomId: 'reading',
    slotIndex: 1,
    title: 'Kiln — Empty Tables',
    subtitle: 'Night tables and chairs waiting under a lit bridge, still and unoccupied.',
    format: 'singular',
    wall: 'left',
    widthInches: 22,
    heightInches: 16,
    matInches: 2.25,
    plates: [
      {
        manifestPath: 'bw/30570008-kiln.JPG',
        alt: 'Black-and-white night view of empty cafe tables beneath a lit bridge',
        masterWidth: 6305,
        masterHeight: 4181,
      },
    ],
  },
  {
    id: 'reading-rain-puddle',
    roomId: 'reading',
    slotIndex: 2,
    title: 'Rain Puddle Ripples',
    subtitle: 'A fallen branch and autumn leaves ringing a rain-dark puddle.',
    format: 'singular',
    wall: 'center-left',
    widthInches: 20,
    heightInches: 16,
    matInches: 2,
    plates: [
      {
        manifestPath: 'color/rain-puddle-ripples.jpg',
        alt: 'Raindrops rippling a puddle scattered with autumn leaves and a thin branch',
      },
    ],
  },
  {
    id: 'reading-moth-mirror',
    roomId: 'reading',
    slotIndex: 3,
    title: 'Moth — Convex Mirror',
    subtitle: 'A quiet self-portrait held inside a round street mirror.',
    format: 'singular',
    wall: 'center-right',
    widthInches: 22,
    heightInches: 16,
    matInches: 2,
    plates: [
      {
        manifestPath: 'bw/000220500023-moth.jpg',
        alt: 'Black-and-white self-portrait reflected in a convex circular street mirror',
        masterWidth: 6728,
        masterHeight: 4461,
      },
    ],
  },
  {
    id: 'reading-chrome-orbs',
    roomId: 'reading',
    slotIndex: 4,
    title: 'Chrome Orbs',
    subtitle: 'Mirrored spheres stacking a warped city skyline in winter branches.',
    format: 'singular',
    wall: 'right',
    widthInches: 22,
    heightInches: 16,
    matInches: 2,
    plates: [
      {
        manifestPath: 'bw/bw-02-000230040012.jpg',
        alt: 'Black-and-white chrome spheres reflecting buildings and bare winter trees',
      },
    ],
  },
];

/** Returns the curated framed works hung inside a given room. */
export function worksForRoom(roomId: LoftRoomId): readonly FramedWork[] {
  return FRAMED_WORKS.filter((work) => work.roomId === roomId);
}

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

/** Resolves the window lighting mood from the visitor's local wall-clock hour. */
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

export function roomLabel(roomId: LoftRoomId): string {
  switch (roomId) {
    case 'living':
      return LOFT_ROOMS.living.name;
    case 'gallery':
      return LOFT_ROOMS.gallery.name;
    case 'bedroom':
      return LOFT_ROOMS.bedroom.name;
    case 'reading':
      return LOFT_ROOMS.reading.name;
    default:
      return assertNever(roomId);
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
      return 'Back Wall · Far Left';
    case 'center-left':
      return 'Back Wall · Left';
    case 'center-right':
      return 'Back Wall · Right';
    case 'right':
      return 'Back Wall · Far Right';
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

/** Builds pre-filled inquiry notes including room, format, dimensions, and chosen frame finish. */
export function buildWorkInquiryNotes(work: FramedWork, finish: FrameFinish): string {
  return [
    `Room: ${roomLabel(work.roomId)}`,
    `Framed work: ${work.title}`,
    `Format: ${framedFormatLabel(work.format)}`,
    `Physical size: ${formatDimensionsInches(work)}`,
    `Frame finish: ${frameFinishLabel(finish)}`,
  ].join('\n');
}
