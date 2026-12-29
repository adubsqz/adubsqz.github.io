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
  findPressedEdgeExit,
  findTriggeredDoorway,
  floorXBoundsAt,
  hotspotForWall,
  roomNavigationConfig,
  spriteDepthScale,
  stagePointFromNormalized,
  stepTowardTarget,
} from './loft-navigation';

describe('loft-navigation multi-room walkable floor physics & doorways', () => {
  it('clamps points inside each room floor and steers outside furniture', () => {
    const tooHigh = clampToLoftFloor({ x: 600, y: 100 }, 'gallery');
    expect(tooHigh.y).toBe(FLOOR_MIN_Y);

    const tooLow = clampToLoftFloor({ x: 600, y: 900 }, 'gallery');
    expect(tooLow.y).toBe(FLOOR_MAX_Y);

    const backBounds = floorXBoundsAt(FLOOR_MIN_Y, 'gallery');
    const frontBounds = floorXBoundsAt(FLOOR_MAX_Y, 'gallery');
    expect(frontBounds.minX).toBeLessThan(backBounds.minX);
    expect(frontBounds.maxX).toBeGreaterThan(backBounds.maxX);

    const pushedOutTop = clampToLoftFloor({ x: 460, y: BENCH_RECT.minY + 8 }, 'gallery');
    expect(pushedOutTop.y).toBe(BENCH_RECT.minY);

    const pushedOutBottom = clampToLoftFloor({ x: 460, y: BENCH_RECT.maxY - 8 }, 'gallery');
    expect(pushedOutBottom.y).toBe(BENCH_RECT.maxY);

    const pushedOutLeft = clampToLoftFloor({ x: BENCH_RECT.minX + 6, y: 530 }, 'gallery');
    expect(pushedOutLeft.x).toBe(BENCH_RECT.minX);

    const pushedOutRight = clampToLoftFloor({ x: BENCH_RECT.maxX - 6, y: 530 }, 'gallery');
    expect(pushedOutRight.x).toBe(BENCH_RECT.maxX);

    const livingCfg = roomNavigationConfig('living');
    const livingTable = livingCfg.obstacles.find((obs) => obs.minX === 318)!;
    const livingTablePush = clampToLoftFloor({ x: 480, y: livingTable.minY + 12 }, 'living');
    expect(livingTablePush.y).toBe(livingTable.minY);

    const bedroomCfg = roomNavigationConfig('bedroom');
    const dresser = bedroomCfg.obstacles[1];
    // Point sits closer to the dresser's left face than its floor-min edge.
    const dresserPush = clampToLoftFloor({ x: dresser.minX + 4, y: dresser.minY + 12 }, 'bedroom');
    expect(dresserPush.x).toBe(dresser.minX);
    expect(dresserPush.y).toBeGreaterThanOrEqual(bedroomCfg.floorMinY);

    const bedroomRightHall = clampToLoftFloor({ x: 1080, y: 10 }, 'bedroom');
    expect(bedroomRightHall.y).toBe(bedroomCfg.floorMinY);
    expect(findPressedEdgeExit(bedroomRightHall, 'bedroom', 0, -1)?.targetRoomId).toBe('living');

    const bedroomRightDoor = clampToLoftFloor({ x: 2000, y: 602 }, 'bedroom');
    expect(bedroomRightDoor.x).toBeGreaterThan(1100);
    expect(findPressedEdgeExit(bedroomRightDoor, 'bedroom', 1, 0)?.targetRoomId).toBe('reading');

    const readingUp = clampToLoftFloor({ x: 600, y: 10 }, 'reading');
    expect(readingUp.y).toBe(roomNavigationConfig('reading').floorMinY);
    expect(findPressedEdgeExit(readingUp, 'reading', 0, -1)?.targetRoomId).toBe('gallery');
  });

  it('connects the four rooms through left/right/up/down doorways', () => {
    const livingDoors = doorwaysForRoom('living');
    expect(livingDoors.map((d) => d.side).sort()).toEqual(['down', 'right']);
    expect(livingDoors.find((d) => d.side === 'right')?.targetRoomId).toBe('gallery');
    expect(livingDoors.find((d) => d.side === 'down')?.targetRoomId).toBe('bedroom');

    const galleryDoors = doorwaysForRoom('gallery');
    expect(galleryDoors.map((d) => d.targetRoomId).sort()).toEqual(['living', 'reading']);

    const bedroomDoors = doorwaysForRoom('bedroom');
    expect(bedroomDoors.map((d) => d.targetRoomId).sort()).toEqual(['living', 'reading']);

    const readingDoors = doorwaysForRoom('reading');
    expect(readingDoors.map((d) => d.targetRoomId).sort()).toEqual(['bedroom', 'gallery']);

    expect(findTriggeredDoorway(galleryDoors[0].trigger, 'gallery')?.targetRoomId).toBe(
      galleryDoors[0].targetRoomId,
    );
    expect(findTriggeredDoorway({ x: 600, y: 400 }, 'gallery')).toBeNull();

    const livingRight = livingDoors.find((d) => d.side === 'right')!;
    const rightEdge = clampToLoftFloor({ x: 2000, y: livingRight.trigger.y }, 'living');
    expect(findPressedEdgeExit(rightEdge, 'living', 1, 0)?.targetRoomId).toBe('gallery');
    expect(findPressedEdgeExit(livingRight.trigger, 'living', 1, 0)?.targetRoomId).toBe('gallery');

    const livingDown = clampToLoftFloor({ x: 600, y: 900 }, 'living');
    expect(findPressedEdgeExit(livingDown, 'living', 0, 1)?.targetRoomId).toBe('bedroom');

    const bedroomUp = clampToLoftFloor({ x: 600, y: 10 }, 'bedroom');
    expect(findPressedEdgeExit(bedroomUp, 'bedroom', 0, -1)?.targetRoomId).toBe('living');

    const bedroomUpFromRightArrival = clampToLoftFloor({ x: 960, y: 10 }, 'bedroom');
    expect(findPressedEdgeExit(bedroomUpFromRightArrival, 'bedroom', 0, -1)?.targetRoomId).toBe(
      'living',
    );

    const readingUpFromLeftArrival = clampToLoftFloor({ x: 210, y: 10 }, 'reading');
    expect(findPressedEdgeExit(readingUpFromLeftArrival, 'reading', 0, -1)?.targetRoomId).toBe(
      'gallery',
    );

    const readingLeft = clampToLoftFloor({ x: 0, y: 580 }, 'reading');
    expect(findPressedEdgeExit(readingLeft, 'reading', -1, 0)?.targetRoomId).toBe('bedroom');
  });

  it('lands arrivals outside doorway mats so walking after entry does not bounce back', () => {
    for (const roomId of ['living', 'gallery', 'bedroom', 'reading'] as const) {
      for (const doorway of doorwaysForRoom(roomId)) {
        const arrivalRoom = doorway.targetRoomId;
        expect(findTriggeredDoorway(doorway.entryPos, arrivalRoom)).toBeNull();
      }
    }
  });

  it('resolves facing direction and advances smoothly toward click/tap targets', () => {
    expect(directionFromDelta(-10, 2, 'down')).toBe('left');
    expect(directionFromDelta(10, -2, 'down')).toBe('right');
    expect(directionFromDelta(1, -10, 'down')).toBe('up');
    expect(directionFromDelta(1, 10, 'up')).toBe('down');
    expect(directionFromDelta(0, 0, 'left')).toBe('left');

    const step1 = stepTowardTarget({ x: 400, y: 560 }, { x: 500, y: 560 }, 25, 'up', 'gallery');
    expect(step1.arrived).toBe(false);
    expect(step1.direction).toBe('right');
    expect(step1.pos.x).toBeCloseTo(425, 1);

    const stepArrive = stepTowardTarget({ x: 490, y: 560 }, { x: 500, y: 560 }, 25, 'up', 'gallery');
    expect(stepArrive.arrived).toBe(true);
    expect(stepArrive.pos).toEqual({ x: 500, y: 560 });

    const norm = stagePointFromNormalized(0.5, 0.6, 'gallery');
    expect(norm.x).toBe(600);
    expect(norm.y).toBeGreaterThanOrEqual(FLOOR_MIN_Y);
  });

  it('detects the closest framed work across the back-wall slots and scales sprite with depth', () => {
    const galleryWorks = worksForRoom('gallery');
    expect(findNearbyWork(hotspotForWall('left', 'gallery'), galleryWorks)?.wall).toBe('left');
    expect(findNearbyWork(hotspotForWall('center-left', 'gallery'), galleryWorks)?.wall).toBe(
      'center-left',
    );
    expect(findNearbyWork(hotspotForWall('center-right', 'gallery'), galleryWorks)?.wall).toBe(
      'center-right',
    );
    expect(findNearbyWork(hotspotForWall('right', 'gallery'), galleryWorks)?.wall).toBe('right');
    expect(findNearbyWork({ x: 90, y: 630 }, galleryWorks)).toBeNull();

    expect(spriteDepthScale(FLOOR_MAX_Y, 'gallery')).toBeGreaterThan(
      spriteDepthScale(FLOOR_MIN_Y, 'gallery'),
    );
  });
});
