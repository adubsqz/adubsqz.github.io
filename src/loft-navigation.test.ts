import { describe, expect, it } from 'vitest';
import { worksForRoom } from './framed-wall';
import {
  BENCH_RECT,
  FLOOR_MAX_Y,
  FLOOR_MIN_Y,
  clampToLoftFloor,
  directionFromDelta,
  doorwaysForRoom,
  findNearbyWork,
  findTriggeredDoorway,
  floorXBoundsAt,
  hotspotForWall,
  roomNavigationConfig,
  spriteDepthScale,
  stagePointFromNormalized,
  stepTowardTarget,
} from './loft-navigation';

describe('loft-navigation multi-room walkable floor physics & doorways', () => {
  it('clamps points inside each room floor trapezoid and steers outside center furniture', () => {
    const tooHigh = clampToLoftFloor({ x: 600, y: 100 }, 'gallery');
    expect(tooHigh.y).toBe(FLOOR_MIN_Y);

    const tooLow = clampToLoftFloor({ x: 600, y: 900 }, 'gallery');
    expect(tooLow.y).toBe(FLOOR_MAX_Y);

    const backBounds = floorXBoundsAt(FLOOR_MIN_Y, 'gallery');
    const frontBounds = floorXBoundsAt(FLOOR_MAX_Y, 'gallery');
    expect(frontBounds.minX).toBeLessThan(backBounds.minX);
    expect(frontBounds.maxX).toBeGreaterThan(backBounds.maxX);

    const pushedOutTop = clampToLoftFloor({ x: 600, y: BENCH_RECT.minY + 8 }, 'gallery');
    expect(pushedOutTop.y).toBe(BENCH_RECT.minY);

    const pushedOutBottom = clampToLoftFloor({ x: 600, y: BENCH_RECT.maxY - 8 }, 'gallery');
    expect(pushedOutBottom.y).toBe(BENCH_RECT.maxY);

    const pushedOutLeft = clampToLoftFloor({ x: BENCH_RECT.minX + 6, y: 530 }, 'gallery');
    expect(pushedOutLeft.x).toBe(BENCH_RECT.minX);

    const pushedOutRight = clampToLoftFloor({ x: BENCH_RECT.maxX - 6, y: 530 }, 'gallery');
    expect(pushedOutRight.x).toBe(BENCH_RECT.maxX);

    // House sofa blocks center foreground while keeping back wall walkway open
    const houseCfg = roomNavigationConfig('house');
    const houseSofaPush = clampToLoftFloor({ x: 600, y: houseCfg.obstacle.minY + 12 }, 'house');
    expect(houseSofaPush.y).toBe(houseCfg.obstacle.minY);

    // Mercantile flat-file cabinet steers cleanly around center
    const mercCfg = roomNavigationConfig('mercantile');
    const mercPush = clampToLoftFloor({ x: mercCfg.obstacle.minX + 8, y: 520 }, 'mercantile');
    expect(mercPush.x).toBe(mercCfg.obstacle.minX);
  });

  it('connects House <-> Gallery <-> Mercantile through walkable left/right doorways', () => {
    const houseDoors = doorwaysForRoom('house');
    expect(houseDoors).toHaveLength(1);
    expect(houseDoors[0].side).toBe('right');
    expect(houseDoors[0].targetRoomId).toBe('gallery');

    const galleryDoors = doorwaysForRoom('gallery');
    expect(galleryDoors).toHaveLength(2);
    expect(galleryDoors.map((d) => d.targetRoomId)).toEqual(['house', 'mercantile']);

    const mercantileDoors = doorwaysForRoom('mercantile');
    expect(mercantileDoors).toHaveLength(1);
    expect(mercantileDoors[0].side).toBe('left');
    expect(mercantileDoors[0].targetRoomId).toBe('gallery');

    // Stepping on Gallery's left doorway mat triggers House; stepping on middle floor triggers null
    expect(findTriggeredDoorway(galleryDoors[0].trigger, 'gallery')?.targetRoomId).toBe('house');
    expect(findTriggeredDoorway(galleryDoors[1].trigger, 'gallery')?.targetRoomId).toBe('mercantile');
    expect(findTriggeredDoorway({ x: 600, y: 400 }, 'gallery')).toBeNull();
  });

  it('resolves facing direction and advances smoothly toward click/tap targets', () => {
    expect(directionFromDelta(-10, 2, 'down')).toBe('left');
    expect(directionFromDelta(10, -2, 'down')).toBe('right');
    expect(directionFromDelta(1, -10, 'down')).toBe('up');
    expect(directionFromDelta(1, 10, 'up')).toBe('down');
    expect(directionFromDelta(0, 0, 'left')).toBe('left');

    const step1 = stepTowardTarget({ x: 400, y: 400 }, { x: 500, y: 400 }, 25, 'up', 'gallery');
    expect(step1.arrived).toBe(false);
    expect(step1.direction).toBe('right');
    expect(step1.pos.x).toBeCloseTo(425, 1);

    const stepArrive = stepTowardTarget({ x: 490, y: 400 }, { x: 500, y: 400 }, 25, 'up', 'gallery');
    expect(stepArrive.arrived).toBe(true);
    expect(stepArrive.pos).toEqual({ x: 500, y: 400 });

    const norm = stagePointFromNormalized(0.5, 0.6, 'gallery');
    expect(norm.x).toBe(600);
    expect(norm.y).toBeGreaterThanOrEqual(FLOOR_MIN_Y);
  });

  it('detects the closest framed work across all four walls and scales sprite with depth', () => {
    const galleryWorks = worksForRoom('gallery');
    expect(findNearbyWork(hotspotForWall('left', 'gallery'), galleryWorks)?.wall).toBe('left');
    expect(findNearbyWork(hotspotForWall('center-left', 'gallery'), galleryWorks)?.wall).toBe(
      'center-left',
    );
    expect(findNearbyWork(hotspotForWall('center-right', 'gallery'), galleryWorks)?.wall).toBe(
      'center-right',
    );
    expect(findNearbyWork(hotspotForWall('right', 'gallery'), galleryWorks)?.wall).toBe('right');
    expect(findNearbyWork({ x: 600, y: 625 }, galleryWorks)).toBeNull();

    expect(spriteDepthScale(FLOOR_MAX_Y, 'gallery')).toBeGreaterThan(
      spriteDepthScale(FLOOR_MIN_Y, 'gallery'),
    );
  });
});
