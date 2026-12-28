import { describe, expect, it } from 'vitest';
import { FRAMED_WORKS } from './framed-wall';
import {
  BENCH_RECT,
  FLOOR_MAX_Y,
  FLOOR_MIN_Y,
  clampToLoftFloor,
  directionFromDelta,
  findNearbyWork,
  floorXBoundsAt,
  hotspotForWall,
  spriteDepthScale,
  stagePointFromNormalized,
  stepTowardTarget,
} from './loft-navigation';

describe('loft-navigation walkable floor physics', () => {
  it('clamps points inside the perspective trapezoid floor and steers outside the bench', () => {
    const tooHigh = clampToLoftFloor({ x: 600, y: 100 });
    expect(tooHigh.y).toBe(FLOOR_MIN_Y);

    const tooLow = clampToLoftFloor({ x: 600, y: 900 });
    expect(tooLow.y).toBe(FLOOR_MAX_Y);

    const backBounds = floorXBoundsAt(FLOOR_MIN_Y);
    const frontBounds = floorXBoundsAt(FLOOR_MAX_Y);
    expect(frontBounds.minX).toBeLessThan(backBounds.minX);
    expect(frontBounds.maxX).toBeGreaterThan(backBounds.maxX);

    const pushedOutTop = clampToLoftFloor({ x: 600, y: BENCH_RECT.minY + 8 });
    expect(pushedOutTop.y).toBe(BENCH_RECT.minY);

    const pushedOutBottom = clampToLoftFloor({ x: 600, y: BENCH_RECT.maxY - 8 });
    expect(pushedOutBottom.y).toBe(BENCH_RECT.maxY);

    const pushedOutLeft = clampToLoftFloor({ x: BENCH_RECT.minX + 6, y: 510 });
    expect(pushedOutLeft.x).toBe(BENCH_RECT.minX);

    const pushedOutRight = clampToLoftFloor({ x: BENCH_RECT.maxX - 6, y: 510 });
    expect(pushedOutRight.x).toBe(BENCH_RECT.maxX);
  });

  it('resolves facing direction and advances smoothly toward click/tap targets', () => {
    expect(directionFromDelta(-10, 2, 'down')).toBe('left');
    expect(directionFromDelta(10, -2, 'down')).toBe('right');
    expect(directionFromDelta(1, -10, 'down')).toBe('up');
    expect(directionFromDelta(1, 10, 'up')).toBe('down');
    expect(directionFromDelta(0, 0, 'left')).toBe('left');

    const step1 = stepTowardTarget({ x: 400, y: 400 }, { x: 500, y: 400 }, 25, 'up');
    expect(step1.arrived).toBe(false);
    expect(step1.direction).toBe('right');
    expect(step1.pos.x).toBeCloseTo(425, 1);

    const stepArrive = stepTowardTarget({ x: 490, y: 400 }, { x: 500, y: 400 }, 25, 'up');
    expect(stepArrive.arrived).toBe(true);
    expect(stepArrive.pos).toEqual({ x: 500, y: 400 });

    const norm = stagePointFromNormalized(0.5, 0.6);
    expect(norm.x).toBe(600);
    expect(norm.y).toBeGreaterThanOrEqual(FLOOR_MIN_Y);
  });

  it('detects the closest framed work within inspect radius and scales sprite with depth', () => {
    const leftSpot = hotspotForWall('left');
    const centerSpot = hotspotForWall('center');
    const rightSpot = hotspotForWall('right');

    expect(findNearbyWork(leftSpot, FRAMED_WORKS)?.wall).toBe('left');
    expect(findNearbyWork(centerSpot, FRAMED_WORKS)?.wall).toBe('center');
    expect(findNearbyWork(rightSpot, FRAMED_WORKS)?.wall).toBe('right');
    expect(findNearbyWork({ x: 600, y: 620 }, FRAMED_WORKS)).toBeNull();

    expect(spriteDepthScale(FLOOR_MAX_Y)).toBeGreaterThan(spriteDepthScale(FLOOR_MIN_Y));
  });
});
