import {
  DEFAULT_ROOM_ID,
  LOFT_ROOMS,
  LOFT_STAGE_HEIGHT,
  LOFT_STAGE_WIDTH,
  type FramedWork,
  type LoftRoomId,
  type LoftWall,
} from './framed-wall';

export type WalkDirection = 'up' | 'down' | 'left' | 'right';
export type DoorwaySide = 'left' | 'right';

export interface LoftPoint {
  x: number;
  y: number;
}

export interface ObstacleRect {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface RoomNavigationConfig {
  floorMinY: number;
  floorMaxY: number;
  floorBackMinX: number;
  floorBackMaxX: number;
  floorFrontMinX: number;
  floorFrontMaxX: number;
  obstacle: ObstacleRect;
  initialPos: LoftPoint;
}

export interface DoorwayTarget {
  side: DoorwaySide;
  targetRoomId: LoftRoomId;
  label: string;
  /** Floor trigger coordinates (in 1200x675 stage pixels) where the threshold mat sits. */
  trigger: LoftPoint;
  /** Where the trainer lands inside the destination room after crossing this doorway. */
  entryPos: LoftPoint;
  entryDirection: WalkDirection;
}

export interface WalkStepResult {
  pos: LoftPoint;
  arrived: boolean;
  direction: WalkDirection;
}

/** Default Gallery floor bounds & bench obstacle (kept exported for clear shared constants). */
export const FLOOR_MIN_Y = 360;
export const FLOOR_MAX_Y = 632;
export const FLOOR_BACK_MIN_X = 256;
export const FLOOR_BACK_MAX_X = 944;
export const FLOOR_FRONT_MIN_X = 112;
export const FLOOR_FRONT_MAX_X = 1088;

export const BENCH_RECT: ObstacleRect = {
  minX: 458,
  maxX: 742,
  minY: 478,
  maxY: 590,
};

/** Trainer starts inside The Gallery near the flagship Blue Triptych. */
export const INITIAL_TRAINER_POS: LoftPoint = { x: 710, y: 392 };

/** Proximity radius (in 1200x675 stage pixels) that triggers the Pokemon `[!]` inspect cue. */
export const INSPECT_RADIUS_PX = 128;

/** Proximity radius (in 1200x675 stage pixels) that walks through a room doorway mat. */
export const DOORWAY_TRIGGER_RADIUS_PX = 64;

function assertNever(value: never): never {
  throw new Error(`Unexpected variant: ${String(value)}`);
}

/** Returns room-specific floor bounds and furniture collision box matched to each HD-2D room backdrop. */
export function roomNavigationConfig(roomId: LoftRoomId = DEFAULT_ROOM_ID): RoomNavigationConfig {
  switch (roomId) {
    case 'house':
      return {
        floorMinY: 326,
        floorMaxY: 632,
        floorBackMinX: 256,
        floorBackMaxX: 944,
        floorFrontMinX: 112,
        floorFrontMaxX: 1088,
        // Cream-linen sofa & walnut coffee table in the lower-center foreground
        obstacle: { minX: 350, maxX: 850, minY: 416, maxY: 632 },
        initialPos: { x: 760, y: 360 },
      };
    case 'gallery':
      return {
        floorMinY: FLOOR_MIN_Y,
        floorMaxY: FLOOR_MAX_Y,
        floorBackMinX: FLOOR_BACK_MIN_X,
        floorBackMaxX: FLOOR_BACK_MAX_X,
        floorFrontMinX: FLOOR_FRONT_MIN_X,
        floorFrontMaxX: FLOOR_FRONT_MAX_X,
        // Low Japanese oak gallery bench
        obstacle: BENCH_RECT,
        initialPos: INITIAL_TRAINER_POS,
      };
    case 'mercantile':
      return {
        floorMinY: 360,
        floorMaxY: 632,
        floorBackMinX: 256,
        floorBackMaxX: 944,
        floorFrontMinX: 112,
        floorFrontMaxX: 1088,
        // Cedar flat-file print browsing island
        obstacle: { minX: 432, maxX: 768, minY: 454, maxY: 626 },
        initialPos: { x: 430, y: 392 },
      };
    default:
      return assertNever(roomId);
  }
}

/** Returns walkable doorways connecting the current room to adjacent rooms. */
export function doorwaysForRoom(roomId: LoftRoomId): readonly DoorwayTarget[] {
  const meta = LOFT_ROOMS[roomId];
  const doorways: DoorwayTarget[] = [];

  if (meta.leftRoomId) {
    doorways.push({
      side: 'left',
      targetRoomId: meta.leftRoomId,
      label: LOFT_ROOMS[meta.leftRoomId].shortName,
      trigger: { x: 196, y: 582 },
      entryPos: { x: 924, y: 564 },
      entryDirection: 'left',
    });
  }

  if (meta.rightRoomId) {
    const rightTriggerX = roomId === 'house' ? 928 : 1004;
    doorways.push({
      side: 'right',
      targetRoomId: meta.rightRoomId,
      label: LOFT_ROOMS[meta.rightRoomId].shortName,
      trigger: { x: rightTriggerX, y: 582 },
      entryPos: { x: 268, y: 564 },
      entryDirection: 'right',
    });
  }

  return doorways;
}

/** Returns the standing inspection spot in front of each of the four wall slots. */
export function hotspotForWall(
  wall: LoftWall,
  roomId: LoftRoomId = DEFAULT_ROOM_ID,
): LoftPoint {
  const backY = roomId === 'house' ? 356 : 386;
  switch (wall) {
    case 'left':
      return { x: 246, y: 468 };
    case 'center-left':
      return { x: 446, y: backY };
    case 'center-right':
      return { x: 754, y: backY };
    case 'right':
      return { x: 954, y: 468 };
    default:
      return assertNever(wall);
  }
}

/** Computes horizontal walkable limits at a given depth `y` (perspective trapezoid). */
export function floorXBoundsAt(
  y: number,
  roomId: LoftRoomId = DEFAULT_ROOM_ID,
): { minX: number; maxX: number } {
  const cfg = roomNavigationConfig(roomId);
  const clampedY = Math.min(cfg.floorMaxY, Math.max(cfg.floorMinY, y));
  const t = (clampedY - cfg.floorMinY) / (cfg.floorMaxY - cfg.floorMinY);
  const minX = cfg.floorBackMinX + (cfg.floorFrontMinX - cfg.floorBackMinX) * t;
  const maxX = cfg.floorBackMaxX + (cfg.floorFrontMaxX - cfg.floorBackMaxX) * t;
  return { minX, maxX };
}

/** Clamps any point inside the room's walkable hardwood floor and outside its center furniture. */
export function clampToLoftFloor(
  point: LoftPoint,
  roomId: LoftRoomId = DEFAULT_ROOM_ID,
): LoftPoint {
  const cfg = roomNavigationConfig(roomId);
  let y = Math.min(cfg.floorMaxY, Math.max(cfg.floorMinY, point.y));
  const { minX, maxX } = floorXBoundsAt(y, roomId);
  let x = Math.min(maxX, Math.max(minX, point.x));

  const obs = cfg.obstacle;
  const insideObstacle = x > obs.minX && x < obs.maxX && y > obs.minY && y < obs.maxY;

  if (insideObstacle) {
    const distTop = Math.abs(y - obs.minY);
    const distBottom = obs.maxY < cfg.floorMaxY ? Math.abs(obs.maxY - y) : Infinity;
    const distLeft = Math.abs(x - obs.minX);
    const distRight = Math.abs(obs.maxX - x);
    const nearest = Math.min(distTop, distBottom, distLeft, distRight);

    if (nearest === distTop) y = obs.minY;
    else if (nearest === distBottom) y = obs.maxY;
    else if (nearest === distLeft) x = obs.minX;
    else x = obs.maxX;
  }

  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

/** Resolves facing direction from a movement delta. */
export function directionFromDelta(
  dx: number,
  dy: number,
  fallback: WalkDirection,
): WalkDirection {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return fallback;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx < 0 ? 'left' : 'right';
  }
  return dy < 0 ? 'up' : 'down';
}

/** Advances the trainer smoothly toward a click/tap destination on the floor. */
export function stepTowardTarget(
  current: LoftPoint,
  target: LoftPoint,
  maxStep: number,
  currentDirection: WalkDirection,
  roomId: LoftRoomId = DEFAULT_ROOM_ID,
): WalkStepResult {
  const safeTarget = clampToLoftFloor(target, roomId);
  const dx = safeTarget.x - current.x;
  const dy = safeTarget.y - current.y;
  const dist = Math.hypot(dx, dy);

  if (dist <= maxStep || dist < 0.5) {
    return {
      pos: safeTarget,
      arrived: true,
      direction: directionFromDelta(dx, dy, currentDirection),
    };
  }

  const next = clampToLoftFloor(
    {
      x: current.x + (dx / dist) * maxStep,
      y: current.y + (dy / dist) * maxStep,
    },
    roomId,
  );

  const moved = Math.hypot(next.x - current.x, next.y - current.y);
  return {
    pos: next,
    arrived: moved < 0.25,
    direction: directionFromDelta(dx, dy, currentDirection),
  };
}

/** Converts a normalized client pointer fraction (0..1) into clamped room stage coordinates. */
export function stagePointFromNormalized(
  normX: number,
  normY: number,
  roomId: LoftRoomId = DEFAULT_ROOM_ID,
): LoftPoint {
  return clampToLoftFloor(
    {
      x: normX * LOFT_STAGE_WIDTH,
      y: normY * LOFT_STAGE_HEIGHT,
    },
    roomId,
  );
}

/** Returns the closest framed work within `radiusPx` of the trainer, or `null` if none is close. */
export function findNearbyWork(
  pos: LoftPoint,
  works: readonly FramedWork[],
  radiusPx: number = INSPECT_RADIUS_PX,
  roomId: LoftRoomId = DEFAULT_ROOM_ID,
): FramedWork | null {
  let closest: FramedWork | null = null;
  let bestDist = Infinity;

  for (const work of works) {
    const spot = hotspotForWall(work.wall, roomId);
    const dist = Math.hypot(pos.x - spot.x, pos.y - spot.y);
    if (dist <= radiusPx && dist < bestDist) {
      bestDist = dist;
      closest = work;
    }
  }

  return closest;
}

/** Returns a doorway if the trainer stepped onto its floor threshold mat, or `null`. */
export function findTriggeredDoorway(
  pos: LoftPoint,
  roomId: LoftRoomId,
  radiusPx: number = DOORWAY_TRIGGER_RADIUS_PX,
): DoorwayTarget | null {
  const doorways = doorwaysForRoom(roomId);
  for (const doorway of doorways) {
    const dist = Math.hypot(pos.x - doorway.trigger.x, pos.y - doorway.trigger.y);
    if (dist <= radiusPx) {
      return doorway;
    }
  }
  return null;
}

/** Subtle depth scaling as the sprite walks from the back wall toward the foreground. */
export function spriteDepthScale(y: number, roomId: LoftRoomId = DEFAULT_ROOM_ID): number {
  const cfg = roomNavigationConfig(roomId);
  const clampedY = Math.min(cfg.floorMaxY, Math.max(cfg.floorMinY, y));
  const t = (clampedY - cfg.floorMinY) / (cfg.floorMaxY - cfg.floorMinY);
  return Number((0.86 + t * 0.24).toFixed(3));
}
