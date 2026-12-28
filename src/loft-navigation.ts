import {
  LOFT_STAGE_HEIGHT,
  LOFT_STAGE_WIDTH,
  type FramedWork,
  type LoftWall,
} from './framed-wall';

export type WalkDirection = 'up' | 'down' | 'left' | 'right';

export interface LoftPoint {
  x: number;
  y: number;
}

export interface WalkStepResult {
  pos: LoftPoint;
  arrived: boolean;
  direction: WalkDirection;
}

/** Walkable warehouse floor bounds inside the 1200x675 loft coordinate space. */
export const FLOOR_MIN_Y = 368;
export const FLOOR_MAX_Y = 626;
export const FLOOR_BACK_MIN_X = 288;
export const FLOOR_BACK_MAX_X = 912;
export const FLOOR_FRONT_MIN_X = 148;
export const FLOOR_FRONT_MAX_X = 1052;

/** Foreground timber-and-iron gallery bench footprint to steer around. */
export const BENCH_RECT = {
  minX: 446,
  maxX: 754,
  minY: 454,
  maxY: 572,
} as const;

export const INITIAL_TRAINER_POS: LoftPoint = { x: 536, y: 452 };

/** Proximity radius (in 1200x675 stage pixels) that triggers the Pokemon `[!]` cue. */
export const INSPECT_RADIUS_PX = 138;

function assertNever(value: never): never {
  throw new Error(`Unexpected wall: ${String(value)}`);
}

/** Returns the standing inspection spot in front of each of the three horseshoe walls. */
export function hotspotForWall(wall: LoftWall): LoftPoint {
  switch (wall) {
    case 'left':
      return { x: 256, y: 468 };
    case 'center':
      return { x: 600, y: 386 };
    case 'right':
      return { x: 944, y: 468 };
    default:
      return assertNever(wall);
  }
}

/** Computes horizontal walkable limits at a given depth `y` (perspective trapezoid). */
export function floorXBoundsAt(y: number): { minX: number; maxX: number } {
  const clampedY = Math.min(FLOOR_MAX_Y, Math.max(FLOOR_MIN_Y, y));
  const t = (clampedY - FLOOR_MIN_Y) / (FLOOR_MAX_Y - FLOOR_MIN_Y);
  const minX = FLOOR_BACK_MIN_X + (FLOOR_FRONT_MIN_X - FLOOR_BACK_MIN_X) * t;
  const maxX = FLOOR_BACK_MAX_X + (FLOOR_FRONT_MAX_X - FLOOR_BACK_MAX_X) * t;
  return { minX, maxX };
}

/** Clamps any point inside the walkable industrial loft floor and outside the bench footprint. */
export function clampToLoftFloor(point: LoftPoint): LoftPoint {
  let y = Math.min(FLOOR_MAX_Y, Math.max(FLOOR_MIN_Y, point.y));
  const { minX, maxX } = floorXBoundsAt(y);
  let x = Math.min(maxX, Math.max(minX, point.x));

  const insideBench =
    x > BENCH_RECT.minX &&
    x < BENCH_RECT.maxX &&
    y > BENCH_RECT.minY &&
    y < BENCH_RECT.maxY;

  if (insideBench) {
    const distTop = Math.abs(y - BENCH_RECT.minY);
    const distBottom = Math.abs(BENCH_RECT.maxY - y);
    const distLeft = Math.abs(x - BENCH_RECT.minX);
    const distRight = Math.abs(BENCH_RECT.maxX - x);
    const nearest = Math.min(distTop, distBottom, distLeft, distRight);

    if (nearest === distTop) y = BENCH_RECT.minY;
    else if (nearest === distBottom) y = BENCH_RECT.maxY;
    else if (nearest === distLeft) x = BENCH_RECT.minX;
    else x = BENCH_RECT.maxX;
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
): WalkStepResult {
  const safeTarget = clampToLoftFloor(target);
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

  const next = clampToLoftFloor({
    x: current.x + (dx / dist) * maxStep,
    y: current.y + (dy / dist) * maxStep,
  });

  const moved = Math.hypot(next.x - current.x, next.y - current.y);
  return {
    pos: next,
    arrived: moved < 0.25,
    direction: directionFromDelta(dx, dy, currentDirection),
  };
}

/** Converts a normalized client pointer fraction (0..1) into clamped loft stage coordinates. */
export function stagePointFromNormalized(normX: number, normY: number): LoftPoint {
  return clampToLoftFloor({
    x: normX * LOFT_STAGE_WIDTH,
    y: normY * LOFT_STAGE_HEIGHT,
  });
}

/** Returns the closest framed work within `radiusPx` of the trainer, or `null` if none is close. */
export function findNearbyWork(
  pos: LoftPoint,
  works: readonly FramedWork[],
  radiusPx: number = INSPECT_RADIUS_PX,
): FramedWork | null {
  let closest: FramedWork | null = null;
  let bestDist = Infinity;

  for (const work of works) {
    const spot = hotspotForWall(work.wall);
    const dist = Math.hypot(pos.x - spot.x, pos.y - spot.y);
    if (dist <= radiusPx && dist < bestDist) {
      bestDist = dist;
      closest = work;
    }
  }

  return closest;
}

/** Subtle depth scaling as the sprite walks from the back concrete wall toward the foreground. */
export function spriteDepthScale(y: number): number {
  const clampedY = Math.min(FLOOR_MAX_Y, Math.max(FLOOR_MIN_Y, y));
  const t = (clampedY - FLOOR_MIN_Y) / (FLOOR_MAX_Y - FLOOR_MIN_Y);
  return Number((0.88 + t * 0.22).toFixed(3));
}
