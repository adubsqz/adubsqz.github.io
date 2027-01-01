import type { Photo } from './types';

export type LoftRoomId = 'blue-living' | 'two-story-loft' | 'yellow-chair';
export type FramedFormat = 'singular' | 'triptych' | 'mosaic';
export type FrameFinish = 'matte-black' | 'studio-white' | 'acrylic';
export type LoftWall = 'left' | 'center-left' | 'center-right' | 'right';
export type FramedSlotIndex = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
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
  slotIndex: FramedSlotIndex;
  title: string;
  subtitle: string;
  format: FramedFormat;
  wall: LoftWall;
  /** Hang center as a percentage of the 16:9 stage. Tuned per room so frames sit on empty wall. */
  hangLeftPercent: number;
  hangTopPercent: number;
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
  number: '01' | '02' | '03';
  name: string;
  shortName: string;
  districtTag: string;
  vibe: string;
  backdropSrc: string;
  backdropAlt: string;
  leftRoomId: LoftRoomId | null;
  rightRoomId: LoftRoomId | null;
}

export interface PixelDimensions {
  widthPx: number;
  heightPx: number;
}

export interface WallBox {
  leftPercent: number;
  topPercent: number;
  rightPercent: number;
  bottomPercent: number;
  widthPercent: number;
  heightPercent: number;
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

/** Logical coordinate system for the 16:9 pixel-art room stage. */
export const LOFT_STAGE_WIDTH = 1200;
export const LOFT_STAGE_HEIGHT = 675;

/** Reference heights/widths in inches anchoring honest physical proportions. */
export const ROOM_SOFA_WIDTH_INCHES = 84;
/** Measured span of the 3-seat sofa in `public/loft/room-scale-sofa.jpg` (% of 16:9 stage width). */
export const ROOM_SOFA_WIDTH_PERCENT = 64.2;
export const ROOM_STAGE_ASPECT_RATIO = 16 / 9;
/** Top edge of the sofa backrest in `public/loft/room-scale-sofa.jpg` (% of stage height). */
export const ROOM_SOFA_TOP_PERCENT = 44.5;

/**
 * Consistent pixels-per-inch scale for framed works hung inside the 1200x675 room stage.
 * Larger than the first four-print hang so pictures read clearly, while Room Scale stays
 * honest to physical inches against the 84" sofa.
 */
export const LOFT_WALL_PPI = 8;

export const DEFAULT_ROOM_ID: LoftRoomId = 'blue-living';
export const LOFT_ROOM_ORDER: readonly LoftRoomId[] = [
  'blue-living',
  'two-story-loft',
  'yellow-chair',
];

export const LOFT_BACKDROP_SRC = `${publicBase}/loft/room-blue-living.jpg`;
export const ROOM_SOFA_BACKDROP_SRC = `${publicBase}/loft/room-scale-sofa.jpg`;

export const LOFT_ROOMS: Record<LoftRoomId, LoftRoomMeta> = {
  'blue-living': {
    id: 'blue-living',
    number: '01',
    name: 'Blue Living Room',
    shortName: 'Blue Living',
    districtTag: 'Pale Brick · Sofa & Plants',
    vibe: 'Light-blue brick, a white sofa, striped rug, and checkered floor — calm home studies hung on the empty brick.',
    backdropSrc: `${publicBase}/loft/room-blue-living.jpg`,
    backdropAlt:
      'Pixel-art blue living room with pale brick, white sofa, striped rug, checkered floor, and empty wall space for photographs',
    leftRoomId: null,
    rightRoomId: 'two-story-loft',
  },
  'two-story-loft': {
    id: 'two-story-loft',
    number: '02',
    name: 'Two-Story Loft',
    shortName: 'Loft',
    districtTag: 'Teal Mezzanine · Stairs & Books',
    vibe: 'Orange sofa below, teal upper wall, bookshelves, and stairs — architectural and city frames on the open walls.',
    backdropSrc: `${publicBase}/loft/room-two-story-loft.jpg`,
    backdropAlt:
      'Pixel-art two-story loft with orange sofa, teal upper wall, bookshelves, stairs, and empty wall space for photographs',
    leftRoomId: 'blue-living',
    rightRoomId: 'yellow-chair',
  },
  'yellow-chair': {
    id: 'yellow-chair',
    number: '03',
    name: 'Yellow Chair Room',
    shortName: 'Yellow Chair',
    districtTag: 'Vintage Wallpaper · Chair & CRT',
    vibe: 'Yellow armchair, vintage television, and patterned wallpaper — warmer domestic frames on the open wall.',
    backdropSrc: `${publicBase}/loft/room-yellow-chair.jpg`,
    backdropAlt:
      'Pixel-art sitting room with yellow armchair, vintage CRT, patterned wallpaper, and empty wall space for photographs',
    leftRoomId: 'two-story-loft',
    rightRoomId: null,
  },
};

export const FRAME_FINISHES: readonly FrameFinish[] = ['matte-black', 'studio-white', 'acrylic'];
export const DEFAULT_FRAME_FINISH: FrameFinish = 'matte-black';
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
 * Curated framed works spanning three swipeable pixel-art rooms.
 * Every plate uses an already-resized, ©-watermarked photograph from `src/gallery-manifest.json`.
 *
 * HOW TO UPDATE MEASUREMENTS OR EXTERNAL BUY LINKS:
 * 1. Exact dimensions: edit `widthInches` and `heightInches` on any piece below. Both the
 *    in-room wall hanging size and the 84" sofa Room Scale preview update mathematically.
 * 2. External checkout (e.g. Etsy): set `buyUrl: 'https://www.etsy.com/listing/...'` on any piece.
 *    When omitted, "Buy now" opens the existing print quote inquiry modal instead.
 */
export const FRAMED_WORKS: readonly FramedWork[] = [
  // ── 01 · BLUE LIVING ROOM (cool domestic color, plants, quiet streets) ──────────────
  {
    id: 'blue-creekside-mint',
    roomId: 'blue-living',
    slotIndex: 1,
    title: 'Creekside Mint',
    subtitle: 'Sun-dappled mint timber facade framed by overhanging creek greenery.',
    format: 'singular',
    wall: 'left',
    hangLeftPercent: 25,
    hangTopPercent: 23,
    widthInches: 14,
    heightInches: 18,
    matInches: 1.25,
    plates: [
      {
        manifestPath: 'color/creekside-mint-building.jpg',
        alt: 'Sunlit pastel mint building seen through lush overhanging green foliage',
      },
    ],
  },
  {
    id: 'blue-garden-house',
    roomId: 'blue-living',
    slotIndex: 2,
    title: 'Garden House',
    subtitle: 'A pale garden house tucked into deep summer greenery.',
    format: 'singular',
    wall: 'center-left',
    hangLeftPercent: 37.5,
    hangTopPercent: 22,
    widthInches: 18,
    heightInches: 14,
    matInches: 1.25,
    plates: [
      {
        manifestPath: 'color/colorfulhousegreenery.jpg',
        alt: 'Pale house and porch framed by dense garden greenery',
      },
    ],
  },
  {
    id: 'blue-hospital-windows',
    roomId: 'blue-living',
    slotIndex: 3,
    title: 'Hospital Windows',
    subtitle: 'Cool blue glass and reflected sky across a modernist facade.',
    format: 'singular',
    wall: 'center-right',
    hangLeftPercent: 64,
    hangTopPercent: 22,
    widthInches: 18,
    heightInches: 14,
    matInches: 1.25,
    plates: [
      {
        manifestPath: 'color/hospitalwindows.jpg',
        alt: 'Reflective blue modernist architectural windows',
        masterWidth: 5712,
        masterHeight: 4284,
      },
    ],
  },
  {
    id: 'blue-fire-escape',
    roomId: 'blue-living',
    slotIndex: 4,
    title: 'Green Fire Escape',
    subtitle: 'Painted metal stairs climbing a brick wall in late-day light.',
    format: 'singular',
    wall: 'right',
    hangLeftPercent: 77,
    hangTopPercent: 23,
    widthInches: 14,
    heightInches: 18,
    matInches: 1.25,
    plates: [
      {
        manifestPath: 'color/green-fire-escape.jpg',
        alt: 'Green metal fire escape climbing a sunlit brick building',
      },
    ],
  },
  {
    id: 'blue-ka-tower',
    roomId: 'blue-living',
    slotIndex: 5,
    title: 'KA Water Tower',
    subtitle: 'A pale water tower rising through summer leaves.',
    format: 'singular',
    wall: 'left',
    hangLeftPercent: 31,
    hangTopPercent: 43,
    widthInches: 16,
    heightInches: 12,
    matInches: 0,
    plates: [
      {
        manifestPath: 'color/ka-water-tower.jpg',
        alt: 'Water tower framed by green and red summer foliage',
      },
    ],
  },
  {
    id: 'blue-denver-skyline',
    roomId: 'blue-living',
    slotIndex: 6,
    title: 'Denver Skyline',
    subtitle: 'Downtown towers and a striped chimney in late-day city light.',
    format: 'singular',
    wall: 'center-left',
    hangLeftPercent: 45,
    hangTopPercent: 43,
    widthInches: 16,
    heightInches: 12,
    matInches: 1.25,
    plates: [
      {
        manifestPath: 'color/denver-skyline-pencil.jpg',
        alt: 'Denver downtown skyline with brick towers and a striped chimney',
      },
    ],
  },
  {
    id: 'blue-manhattan-river',
    roomId: 'blue-living',
    slotIndex: 7,
    title: 'Manhattan East River',
    subtitle: 'A long blue skyline across the East River.',
    format: 'singular',
    wall: 'center-right',
    hangLeftPercent: 59,
    hangTopPercent: 43,
    widthInches: 16,
    heightInches: 12,
    matInches: 0,
    plates: [
      {
        manifestPath: 'color/manhattan-east-river.jpg',
        alt: 'Manhattan skyline seen across the East River under a clear sky',
      },
    ],
  },
  {
    id: 'blue-tudor-house',
    roomId: 'blue-living',
    slotIndex: 8,
    title: 'Tudor House',
    subtitle: 'A turreted neighborhood house behind a low metal fence.',
    format: 'singular',
    wall: 'right',
    hangLeftPercent: 73,
    hangTopPercent: 43,
    widthInches: 16,
    heightInches: 12,
    matInches: 1.25,
    plates: [
      {
        manifestPath: 'shooks_run/tudor.jpg',
        alt: 'Tudor-style house with a turret, red door, and garden fence',
      },
    ],
  },

  // ── 02 · TWO-STORY LOFT (stairs, architecture, city night) ──
  {
    id: 'loft-colorful-stairs',
    roomId: 'two-story-loft',
    slotIndex: 1,
    title: 'Colorful Stairs',
    subtitle: 'Painted treads and a graphic stairwell, still and unoccupied.',
    format: 'singular',
    wall: 'left',
    hangLeftPercent: 15,
    hangTopPercent: 20,
    widthInches: 16,
    heightInches: 12,
    matInches: 1.15,
    plates: [
      {
        manifestPath: 'color/colorfulstairs.jpg',
        alt: 'Colorful painted staircase rising through a graphic interior',
        masterWidth: 1024,
        masterHeight: 536,
      },
    ],
  },
  {
    id: 'loft-gothic-church',
    roomId: 'two-story-loft',
    slotIndex: 2,
    title: 'Brick Gothic Church',
    subtitle: 'Warm brick Gothic facade and sunlit tracery against a pale sky.',
    format: 'singular',
    wall: 'center-left',
    hangLeftPercent: 28.5,
    hangTopPercent: 20,
    widthInches: 16,
    heightInches: 12,
    matInches: 1.15,
    plates: [
      {
        manifestPath: 'color/brick-gothic-church.jpg',
        alt: 'Brick Gothic church spires and sunlit tracery',
        masterWidth: 6774,
        masterHeight: 4492,
      },
    ],
  },
  {
    id: 'loft-chinatown-night',
    roomId: 'two-story-loft',
    slotIndex: 3,
    title: 'Chinatown Night',
    subtitle: 'Neon signs and traffic lights stacked down a night street.',
    format: 'singular',
    wall: 'center-right',
    hangLeftPercent: 42,
    hangTopPercent: 20,
    widthInches: 16,
    heightInches: 12,
    matInches: 0,
    plates: [
      {
        manifestPath: 'color/00033195-ames-chinatown.jpg',
        alt: 'Night Chinatown street with neon signs and red traffic lights',
        masterWidth: 6774,
        masterHeight: 4492,
      },
    ],
  },
  {
    id: 'loft-dusk-street',
    roomId: 'two-story-loft',
    slotIndex: 4,
    title: 'Dusk Street',
    subtitle: 'A downtown canyon and crosswalk in hard black-and-white daylight.',
    format: 'singular',
    wall: 'left',
    hangLeftPercent: 16,
    hangTopPercent: 55,
    widthInches: 15,
    heightInches: 12,
    matInches: 1.15,
    plates: [
      {
        manifestPath: 'bw/30570010-dusk.JPG',
        alt: 'Black-and-white downtown street with towers, a crosswalk, and pedestrians',
        masterWidth: 4181,
        masterHeight: 6305,
      },
    ],
  },
  {
    id: 'loft-loam-relief',
    roomId: 'two-story-loft',
    slotIndex: 5,
    title: 'Loam — Stone Relief',
    subtitle: 'Carved twin-owl architectural study on archival cotton rag.',
    format: 'singular',
    wall: 'center-left',
    hangLeftPercent: 28.5,
    hangTopPercent: 55,
    widthInches: 15,
    heightInches: 12,
    matInches: 1.15,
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
    id: 'loft-kiln-night',
    roomId: 'two-story-loft',
    slotIndex: 6,
    title: 'Kiln — Empty Tables',
    subtitle: 'Night tables and chairs waiting under a lit bridge, still and unoccupied.',
    format: 'singular',
    wall: 'center-right',
    hangLeftPercent: 41,
    hangTopPercent: 55,
    widthInches: 15,
    heightInches: 12,
    matInches: 1.15,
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
    id: 'loft-sidewalk-shadows',
    roomId: 'two-story-loft',
    slotIndex: 7,
    title: 'Sidewalk Shadows',
    subtitle: 'Long afternoon shadows and a colonnade along a city sidewalk.',
    format: 'singular',
    wall: 'right',
    hangLeftPercent: 53.5,
    hangTopPercent: 55,
    widthInches: 15,
    heightInches: 12,
    matInches: 0,
    plates: [
      {
        manifestPath: 'bw/sidewalk-shadows.jpg',
        alt: 'Black-and-white city sidewalk with long shadows, parked cars, and a colonnade',
        masterWidth: 6774,
        masterHeight: 4492,
      },
    ],
  },
  {
    id: 'loft-nitehawk-marquee',
    roomId: 'two-story-loft',
    slotIndex: 8,
    title: 'Nitehawk Marquee',
    subtitle: 'A glowing theater marquee on a dark neighborhood street.',
    format: 'singular',
    wall: 'right',
    hangLeftPercent: 66,
    hangTopPercent: 55,
    widthInches: 15,
    heightInches: 12,
    matInches: 1.15,
    plates: [
      {
        manifestPath: 'color/nitehawk-marquee.jpg',
        alt: 'Night view of the Nitehawk theater marquee glowing over the sidewalk',
        masterWidth: 6305,
        masterHeight: 4181,
      },
    ],
  },

  // ── 03 · YELLOW CHAIR ROOM (warm domestic color, vintage dusk, plants) ─
  {
    id: 'yellow-mums',
    roomId: 'yellow-chair',
    slotIndex: 1,
    title: 'Yellow Mums',
    subtitle: 'A dense bouquet of yellow chrysanthemums in warm indoor light.',
    format: 'singular',
    wall: 'left',
    hangLeftPercent: 34,
    hangTopPercent: 12.5,
    widthInches: 16,
    heightInches: 12,
    matInches: 1.25,
    plates: [
      {
        manifestPath: 'color/yellow-mums.jpg',
        alt: 'Close study of yellow chrysanthemums filling the frame',
      },
    ],
  },
  {
    id: 'yellow-pool-dusk',
    roomId: 'yellow-chair',
    slotIndex: 2,
    title: 'Backyard Pool — Dusk',
    subtitle: 'Warm evening turquoise water settling under twilight pines.',
    format: 'singular',
    wall: 'center-left',
    hangLeftPercent: 50,
    hangTopPercent: 12.5,
    widthInches: 16,
    heightInches: 12,
    matInches: 1.25,
    plates: [
      {
        manifestPath: 'color/backyard-pool-dusk.jpg',
        alt: 'Still backyard swimming pool glowing softly at dusk',
      },
    ],
  },
  {
    id: 'yellow-creeper-wall',
    roomId: 'yellow-chair',
    slotIndex: 3,
    title: 'Creeper Wall',
    subtitle: 'Ivy climbing a pale garden wall in late-afternoon green.',
    format: 'singular',
    wall: 'center-right',
    hangLeftPercent: 66,
    hangTopPercent: 12.5,
    widthInches: 16,
    heightInches: 12,
    matInches: 0,
    plates: [
      {
        manifestPath: 'color/creeper-wall.jpg',
        alt: 'Green ivy spreading across a pale garden wall with leaf shadows',
      },
    ],
  },
  {
    id: 'yellow-neon-moon',
    roomId: 'yellow-chair',
    slotIndex: 4,
    title: 'Neon Moon',
    subtitle: 'A glowing circular sign and night color, like a small television sunset.',
    format: 'singular',
    wall: 'right',
    hangLeftPercent: 82,
    hangTopPercent: 12.5,
    widthInches: 16,
    heightInches: 12,
    matInches: 1.25,
    plates: [
      {
        manifestPath: 'color/00033195-ames-neon-moon.jpg',
        alt: 'Night street scene with a glowing circular neon moon sign',
        masterWidth: 6774,
        masterHeight: 4492,
      },
    ],
  },
  {
    id: 'yellow-railing-leak',
    roomId: 'yellow-chair',
    slotIndex: 5,
    title: 'Railing Light Leak',
    subtitle: 'Warm window blinds striped across a dark railing.',
    format: 'singular',
    wall: 'left',
    hangLeftPercent: 38,
    hangTopPercent: 28.6,
    widthInches: 16,
    heightInches: 12,
    matInches: 1.25,
    plates: [
      {
        manifestPath: 'color/railing-light-leak.jpg',
        alt: 'Warm window light leaking across a dark interior railing',
      },
    ],
  },
  {
    id: 'yellow-rain-puddle',
    roomId: 'yellow-chair',
    slotIndex: 6,
    title: 'Rain Puddle',
    subtitle: 'Leaves and rain rings spreading across a quiet puddle.',
    format: 'singular',
    wall: 'center-left',
    hangLeftPercent: 56,
    hangTopPercent: 28.6,
    widthInches: 16,
    heightInches: 12,
    matInches: 0,
    plates: [
      {
        manifestPath: 'color/rain-puddle-ripples.jpg',
        alt: 'Raindrops ringing a puddle scattered with fallen leaves',
      },
    ],
  },
  {
    id: 'yellow-organic-cleaners',
    roomId: 'yellow-chair',
    slotIndex: 7,
    title: 'Organic Cleaners',
    subtitle: 'A green laundromat sign glowing over a night storefront.',
    format: 'singular',
    wall: 'center-right',
    hangLeftPercent: 70,
    hangTopPercent: 28.6,
    widthInches: 16,
    heightInches: 12,
    matInches: 1.25,
    plates: [
      {
        manifestPath: 'color/organic-cleaners.jpg',
        alt: 'Night storefront with a bright green Organic Cleaners laundromat sign',
      },
    ],
  },
];

/** Returns the curated framed works hung inside a given room. */
export function worksForRoom(roomId: LoftRoomId): readonly FramedWork[] {
  return FRAMED_WORKS.filter((work) => work.roomId === roomId);
}

export function defaultHighlightedWorkId(roomId: LoftRoomId): string {
  const first = worksForRoom(roomId)[0];
  if (!first) {
    throw new Error(`Room ${roomId} has no framed works`);
  }
  return first.id;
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

/** Percentage box of a hung work on the 16:9 room stage, centered on its hang point. */
export function frameWallBox(
  work: Pick<FramedWork, 'widthInches' | 'heightInches' | 'hangLeftPercent' | 'hangTopPercent'>,
  ppi: number = LOFT_WALL_PPI,
): WallBox {
  const px = framePixelSize(work, ppi);
  const widthPercent = Number(((px.widthPx / LOFT_STAGE_WIDTH) * 100).toFixed(2));
  const heightPercent = Number(((px.heightPx / LOFT_STAGE_HEIGHT) * 100).toFixed(2));
  const leftPercent = Number((work.hangLeftPercent - widthPercent / 2).toFixed(2));
  const topPercent = Number((work.hangTopPercent - heightPercent / 2).toFixed(2));
  return {
    leftPercent,
    topPercent,
    rightPercent: Number((leftPercent + widthPercent).toFixed(2)),
    bottomPercent: Number((topPercent + heightPercent).toFixed(2)),
    widthPercent,
    heightPercent,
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
    case 'blue-living':
      return LOFT_ROOMS['blue-living'].name;
    case 'two-story-loft':
      return LOFT_ROOMS['two-story-loft'].name;
    case 'yellow-chair':
      return LOFT_ROOMS['yellow-chair'].name;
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
    case 'matte-black':
      return 'Matte Black';
    case 'studio-white':
      return 'Studio White';
    case 'acrylic':
      return 'Acrylic';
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
      return 'Wall · Left';
    case 'center-left':
      return 'Wall · Center Left';
    case 'center-right':
      return 'Wall · Center Right';
    case 'right':
      return 'Wall · Right';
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
