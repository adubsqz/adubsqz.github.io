import type { Photo } from './types';

export type LoftRoomId = 'house' | 'gallery' | 'mercantile';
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

export interface LoftRoomMeta {
  id: LoftRoomId;
  number: '01' | '02' | '03';
  name: string;
  shortName: string;
  districtTag: string;
  vibe: string;
  backdropSrc: string;
  backdropAlt: string;
  backWallTopPercent: number;
  sideWallTopPercent: number;
  leftRoomId: LoftRoomId | null;
  rightRoomId: LoftRoomId | null;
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
 * Keeps all four framed works per room strictly proportional to one another by physical inches
 * while leaving clean limewash plaster breathing room around track lights and wainscoting.
 */
export const LOFT_WALL_PPI = 5.4;

export const DEFAULT_ROOM_ID: LoftRoomId = 'gallery';
export const LOFT_ROOM_ORDER: readonly LoftRoomId[] = ['house', 'gallery', 'mercantile'];

export const LOFT_BACKDROP_SRC = `${publicBase}/loft/room-gallery.jpg`;
export const ROOM_SOFA_BACKDROP_SRC = `${publicBase}/loft/room-scale-sofa.jpg`;

export const LOFT_ROOMS: Record<LoftRoomId, LoftRoomMeta> = {
  house: {
    id: 'house',
    number: '01',
    name: 'The House',
    shortName: 'House',
    districtTag: 'Living Room · Quiet Color',
    vibe: 'Warm oak floors, linen sofa, and calm coastal & dusk studies easy to picture at home.',
    backdropSrc: `${publicBase}/loft/room-house.jpg`,
    backdropAlt: 'Sunlit Tokyo-minimalist living room with warm plaster walls, cream sofa, and oak floorboards',
    backWallTopPercent: 24,
    sideWallTopPercent: 37,
    leftRoomId: null,
    rightRoomId: 'gallery',
  },
  gallery: {
    id: 'gallery',
    number: '02',
    name: 'The Gallery',
    shortName: 'Gallery',
    districtTag: 'Exhibition Hall · Signature Works',
    vibe: 'Chic sunlit plaster hall spotlighting monochrome architecture, the blue triptych, and Gothic tracery.',
    backdropSrc: `${publicBase}/loft/room-gallery.jpg`,
    backdropAlt: 'Chic sunlit Tokyo-inspired photography gallery with three plaster walls, track lighting, and herringbone oak floor',
    backWallTopPercent: 28,
    sideWallTopPercent: 34,
    leftRoomId: 'house',
    rightRoomId: 'mercantile',
  },
  mercantile: {
    id: 'mercantile',
    number: '03',
    name: 'The Mercantile',
    shortName: 'Mercantile',
    districtTag: 'Print Shop · Neon & Redscale',
    vibe: 'Daikanyama-style neighborhood print shop with cedar flat-files, night marquees, neon, and Harmon Redscale.',
    backdropSrc: `${publicBase}/loft/room-mercantile.jpg`,
    backdropAlt: 'Tokyo Daikanyama-style artisanal print shop and mercantile with cedar wainscoting, flat-file cabinet, and warm brass pendants',
    backWallTopPercent: 29,
    sideWallTopPercent: 32,
    leftRoomId: 'gallery',
    rightRoomId: null,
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
 * Twelve curated framed works spanning three interconnected rooms (4 per room).
 * Every plate uses an already-resized, ©-watermarked photograph from `src/gallery-manifest.json`.
 *
 * HOW TO UPDATE MEASUREMENTS OR EXTERNAL BUY LINKS:
 * 1. Exact dimensions: edit `widthInches` and `heightInches` on any piece below. Both the
 *    in-room wall hanging size and the 84" sofa Room Scale preview update mathematically.
 * 2. External checkout (e.g. Etsy): set `buyUrl: 'https://www.etsy.com/listing/...'` on any piece.
 *    When omitted, "Buy now" opens the existing print quote inquiry modal instead.
 */
export const FRAMED_WORKS: readonly FramedWork[] = [
  // ── 01 · THE HOUSE (Quiet color, greenery, coastal stillness & dusk warmth) ──────────────
  {
    id: 'house-creekside-mint',
    roomId: 'house',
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
    id: 'house-driftwood-wash',
    roomId: 'house',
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
    id: 'house-fog-beach-figures',
    roomId: 'house',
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
    id: 'house-backyard-pool-dusk',
    roomId: 'house',
    slotIndex: 4,
    title: 'Backyard Pool — Dusk',
    subtitle: 'Warm evening turquoise water settling under twilight pines.',
    format: 'singular',
    wall: 'right',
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

  // ── 02 · THE GALLERY (Signature monochrome architecture, Blue Triptych & Gothic Mosaic) ──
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

  // ── 03 · THE MERCANTILE (Tokyo-inspired print shop: Neon, Chinatown Dusk, Marquee & Redscale) ─
  {
    id: 'mercantile-chinatown-dusk',
    roomId: 'mercantile',
    slotIndex: 1,
    title: 'Chinatown Dusk',
    subtitle: 'Blue-hour intersection lit by storefront awnings and warm traffic amber.',
    format: 'singular',
    wall: 'left',
    widthInches: 22,
    heightInches: 16,
    matInches: 2,
    plates: [
      {
        manifestPath: 'color/00033195-ames-chinatown.jpg',
        alt: 'Chinatown street corner at dusk with glowing storefront signage and traffic lights',
        masterWidth: 6774,
        masterHeight: 4492,
      },
    ],
  },
  {
    id: 'mercantile-neon-moon',
    roomId: 'mercantile',
    slotIndex: 2,
    title: 'Neon Moon',
    subtitle: 'Emerald crescent neon and ruby bands floating in ink-black night.',
    format: 'singular',
    wall: 'center-left',
    widthInches: 22,
    heightInches: 16,
    matInches: 2,
    plates: [
      {
        manifestPath: 'color/00033195-ames-neon-moon.jpg',
        alt: 'Glowing emerald neon crescent moon with red and gold light bands at night',
        masterWidth: 6774,
        masterHeight: 4492,
      },
    ],
  },
  {
    id: 'mercantile-nitehawk-marquee',
    roomId: 'mercantile',
    slotIndex: 3,
    title: 'Nitehawk Marquee',
    subtitle: 'Crimson cinema lettering glowing across an evening neighborhood block.',
    format: 'singular',
    wall: 'center-right',
    widthInches: 22,
    heightInches: 16,
    matInches: 2,
    plates: [
      {
        manifestPath: 'color/nitehawk-marquee.jpg',
        alt: 'Illuminated red and cream Nitehawk cinema marquee at night',
        masterWidth: 6305,
        masterHeight: 4181,
      },
    ],
  },
  {
    id: 'mercantile-redscale-ferry',
    roomId: 'mercantile',
    slotIndex: 4,
    title: 'Harmon Redscale Ferry',
    subtitle: 'Experimental crimson-amber redscale 35mm harbor crossing.',
    format: 'singular',
    wall: 'right',
    widthInches: 16,
    heightInches: 22,
    matInches: 2,
    plates: [
      {
        manifestPath: 'redscale/redscale-19-harmon-red-ferry.jpg',
        alt: 'Harmon Redscale 35mm film study of a commuter ferry crossing harbor water in deep crimson tones',
      },
    ],
  },
];

/** Returns the four curated framed works hung inside a given room. */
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
    case 'house':
      return LOFT_ROOMS.house.name;
    case 'gallery':
      return LOFT_ROOMS.gallery.name;
    case 'mercantile':
      return LOFT_ROOMS.mercantile.name;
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
      return 'Left Wall';
    case 'center-left':
      return 'Back Wall · Left';
    case 'center-right':
      return 'Back Wall · Right';
    case 'right':
      return 'Right Wall';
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
