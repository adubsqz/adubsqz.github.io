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
export type DoorwaySide = 'left' | 'right' | 'up' | 'down';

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
  obstacles: readonly ObstacleRect[];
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

/** Default Gallery floor bounds (kept exported for shared tests). */
export const FLOOR_MIN_Y = 478;
export const FLOOR_MAX_Y = 642;
export const FLOOR_BACK_MIN_X = 78;
export const FLOOR_BACK_MAX_X = 1122;
export const FLOOR_FRONT_MIN_X = 52;
export const FLOOR_FRONT_MAX_X = 1148;

export const BENCH_RECT: ObstacleRect = {
  minX: 368,
  maxX: 832,
  minY: 492,
  maxY: 538,
};

/** Trainer starts inside the Living Room on the hardwood in front of the coffee table. */
export const INITIAL_TRAINER_POS: LoftPoint = { x: 600, y: 580 };

/** Proximity radius (in 1200x675 stage pixels) that triggers the Pokemon `[!]` inspect cue. */
export const INSPECT_RADIUS_PX = 176;

/** Proximity radius (in 1200x675 stage pixels) that walks through a room doorway mat. */
export const DOORWAY_TRIGGER_RADIUS_PX = 58;

/** How close the trainer must be to a floor edge before a matching arrow press exits the room. */
export const EDGE_EXIT_PAD_PX = 22;

function assertNever(value: never): never {
  throw new Error(`Unexpected variant: ${String(value)}`);
}

const SHARED_FLOOR_X = {
  floorMaxY: FLOOR_MAX_Y,
  floorBackMinX: FLOOR_BACK_MIN_X,
  floorBackMaxX: FLOOR_BACK_MAX_X,
  floorFrontMinX: FLOOR_FRONT_MIN_X,
  floorFrontMaxX: FLOOR_FRONT_MAX_X,
} as const;

/** Returns room-specific floor bounds and furniture collision boxes matched to each straight-on backdrop. */
export function roomNavigationConfig(roomId: LoftRoomId = DEFAULT_ROOM_ID): RoomNavigationConfig {
  switch (roomId) {
    case 'living':
      return {
        ...SHARED_FLOOR_X,
        floorMinY: 468,
        obstacles: [
          // Cream sofa sits against the wall; keep the trainer on the hardwood in front of it
          { minX: 188, maxX: 708, minY: 468, maxY: 498 },
          // Floor speakers and hi-fi credenza
          { minX: 718, maxX: 978, minY: 468, maxY: 508 },
          // Walnut coffee table
          { minX: 318, maxX: 652, minY: 492, maxY: 568 },
          // Brass floor lamp
          { minX: 78, maxX: 168, minY: 478, maxY: 538 },
          // Monstera
          { minX: 1018, maxX: 1142, minY: 478, maxY: 542 },
        ],
        initialPos: INITIAL_TRAINER_POS,
      };
    case 'gallery':
      return {
        ...SHARED_FLOOR_X,
        floorMinY: FLOOR_MIN_Y,
        obstacles: [
          BENCH_RECT,
          { minX: 78, maxX: 176, minY: 488, maxY: 542 },
          { minX: 848, maxX: 948, minY: 488, maxY: 542 },
          { minX: 1004, maxX: 1142, minY: 488, maxY: 548 },
        ],
        initialPos: { x: 600, y: 556 },
      };
    case 'bedroom':
      return {
        ...SHARED_FLOOR_X,
        // Platform bed reaches the foreground; walk the hardwood in front of it
        floorMinY: 556,
        obstacles: [
          { minX: 268, maxX: 868, minY: 556, maxY: 562 },
          // Dresser sits against the right wall, behind the foreground walk strip to Reading.
          { minX: 1008, maxX: 1148, minY: 556, maxY: 578 },
        ],
        initialPos: { x: 600, y: 598 },
      };
    case 'reading':
      return {
        ...SHARED_FLOOR_X,
        // Lounge chair sits on the back of the rug; keep the up-exit hall walkable
        floorMinY: 542,
        obstacles: [
          { minX: 1004, maxX: 1142, minY: 542, maxY: 548 },
        ],
        initialPos: { x: 600, y: 580 },
      };
    default:
      return assertNever(roomId);
  }
}

function oppositeSide(side: DoorwaySide): DoorwaySide {
  switch (side) {
    case 'left':
      return 'right';
    case 'right':
      return 'left';
    case 'up':
      return 'down';
    case 'down':
      return 'up';
    default:
      return assertNever(side);
  }
}

function triggerForSide(side: DoorwaySide, roomId: LoftRoomId): LoftPoint {
  const cfg = roomNavigationConfig(roomId);
  const midY = Math.round((cfg.floorMinY + cfg.floorMaxY) / 2);
  switch (side) {
    case 'left':
      return { x: 64, y: midY };
    case 'right':
      return { x: 1136, y: midY };
    case 'up':
      return { x: 600, y: cfg.floorMinY + 4 };
    case 'down':
      return { x: 600, y: cfg.floorMaxY - 8 };
    default:
      return assertNever(side);
  }
}

function entryDirectionForSide(side: DoorwaySide): WalkDirection {
  switch (side) {
    case 'left':
      return 'left';
    case 'right':
      return 'right';
    case 'up':
      return 'up';
    case 'down':
      return 'down';
    default:
      return assertNever(side);
  }
}

/** Landing spot just inside the destination doorway, inset from the trigger so we do not bounce back. */
function entryPosForArrival(arrivalSide: DoorwaySide, roomId: LoftRoomId): LoftPoint {
  const trigger = triggerForSide(arrivalSide, roomId);
  const cfg = roomNavigationConfig(roomId);
  switch (arrivalSide) {
    case 'left':
      return clampToLoftFloor({ x: 210, y: trigger.y }, roomId);
    case 'right':
      return clampToLoftFloor({ x: 960, y: trigger.y }, roomId);
    case 'up':
      return clampToLoftFloor({ x: trigger.x, y: trigger.y + 42 }, roomId);
    case 'down':
      // Front mats use a 24px trigger; land far enough inland that a side step cannot bounce back.
      return clampToLoftFloor({ x: trigger.x, y: cfg.floorMaxY - 52 }, roomId);
    default:
      return assertNever(arrivalSide);
  }
}

function neighborForSide(roomId: LoftRoomId, side: DoorwaySide): LoftRoomId | null {
  const meta = LOFT_ROOMS[roomId];
  switch (side) {
    case 'left':
      return meta.leftRoomId;
    case 'right':
      return meta.rightRoomId;
    case 'up':
      return meta.upRoomId;
    case 'down':
      return meta.downRoomId;
    default:
      return assertNever(side);
  }
}

/** Returns walkable doorways connecting the current room to adjacent rooms. */
export function doorwaysForRoom(roomId: LoftRoomId): readonly DoorwayTarget[] {
  const sides: readonly DoorwaySide[] = ['left', 'right', 'up', 'down'];
  const doorways: DoorwayTarget[] = [];

  for (const side of sides) {
    const targetRoomId = neighborForSide(roomId, side);
    if (!targetRoomId) continue;
    const arrivalSide = oppositeSide(side);
    doorways.push({
      side,
      targetRoomId,
      label: LOFT_ROOMS[targetRoomId].shortName,
      trigger: triggerForSide(side, roomId),
      entryPos: entryPosForArrival(arrivalSide, targetRoomId),
      entryDirection: entryDirectionForSide(side),
    });
  }

  return doorways;
}

/** Returns the standing inspection spot in front of each of the four back-wall slots. */
export function hotspotForWall(
  wall: LoftWall,
  roomId: LoftRoomId = DEFAULT_ROOM_ID,
): LoftPoint {
  const slot = LOFT_ROOMS[roomId].wallSlots[wall];
  const cfg = roomNavigationConfig(roomId);
  return clampToLoftFloor(
    {
      x: (slot.leftPercent / 100) * LOFT_STAGE_WIDTH,
      y: cfg.floorMinY + 28,
    },
    roomId,
  );
}

/** Computes horizontal walkable limits at a given depth `y` (mild straight-on trapezoid). */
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

function pushOutOfObstacle(
  x: number,
  y: number,
  obs: ObstacleRect,
  floorMaxY: number,
): { x: number; y: number } {
  const insideObstacle = x > obs.minX && x < obs.maxX && y > obs.minY && y < obs.maxY;
  if (!insideObstacle) return { x, y };

  const distTop = Math.abs(y - obs.minY);
  const distBottom = obs.maxY < floorMaxY ? Math.abs(obs.maxY - y) : Infinity;
  const distLeft = Math.abs(x - obs.minX);
  const distRight = Math.abs(obs.maxX - x);
  const nearest = Math.min(distTop, distBottom, distLeft, distRight);

  if (nearest === distTop) return { x, y: obs.minY };
  if (nearest === distBottom) return { x, y: obs.maxY };
  if (nearest === distLeft) return { x: obs.minX, y };
  return { x: obs.maxX, y };
}

/** Clamps any point inside the room's walkable hardwood floor and outside furniture. */
export function clampToLoftFloor(
  point: LoftPoint,
  roomId: LoftRoomId = DEFAULT_ROOM_ID,
): LoftPoint {
  const cfg = roomNavigationConfig(roomId);
  let y = Math.min(cfg.floorMaxY, Math.max(cfg.floorMinY, point.y));
  const { minX, maxX } = floorXBoundsAt(y, roomId);
  let x = Math.min(maxX, Math.max(minX, point.x));

  for (const obs of cfg.obstacles) {
    const pushed = pushOutOfObstacle(x, y, obs, cfg.floorMaxY);
    x = pushed.x;
    y = pushed.y;
  }

  const reb = floorXBoundsAt(y, roomId);
  x = Math.min(reb.maxX, Math.max(reb.minX, x));
  y = Math.min(cfg.floorMaxY, Math.max(cfg.floorMinY, y));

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
    const limit =
      doorway.side === 'up' || doorway.side === 'down' ? Math.min(radiusPx, 24) : radiusPx;
    if (dist <= limit) {
      return doorway;
    }
  }
  return null;
}

/**
 * Pokemon indoor edge walk: if the trainer is pressed against a connected edge
 * and the held arrow/WASD direction points out of the room, return that doorway.
 * Inspect hotspots sit inland of the back-edge pad so walking up to a frame
 * does not change rooms unless the trainer keeps walking into the wall.
 */
export function findPressedEdgeExit(
  pos: LoftPoint,
  roomId: LoftRoomId,
  kx: number,
  ky: number,
  padPx: number = EDGE_EXIT_PAD_PX,
): DoorwayTarget | null {
  const cfg = roomNavigationConfig(roomId);
  const { minX, maxX } = floorXBoundsAt(pos.y, roomId);
  const doorways = doorwaysForRoom(roomId);

  for (const doorway of doorways) {
    switch (doorway.side) {
      case 'left':
        if (kx < 0 && pos.x <= minX + padPx) return doorway;
        break;
      case 'right':
        if (kx > 0 && pos.x >= maxX - padPx) return doorway;
        break;
      case 'up':
        // Full-width back-edge exit so a side-door arrival can still walk up.
        if (ky < 0 && pos.y <= cfg.floorMinY + padPx) {
          return doorway;
        }
        break;
      case 'down':
        // Front edge is a full-width exit so returning from a side room can still walk down.
        if (ky > 0 && pos.y >= cfg.floorMaxY - padPx) {
          return doorway;
        }
        break;
      default:
        return assertNever(doorway.side);
    }
  }

  return null;
}

/** Subtle depth scaling as the sprite walks from the back wall toward the foreground. */
export function spriteDepthScale(y: number, roomId: LoftRoomId = DEFAULT_ROOM_ID): number {
  const cfg = roomNavigationConfig(roomId);
  const clampedY = Math.min(cfg.floorMaxY, Math.max(cfg.floorMinY, y));
  const t = (clampedY - cfg.floorMinY) / (cfg.floorMaxY - cfg.floorMinY);
  return Number((0.9 + t * 0.18).toFixed(3));
}
