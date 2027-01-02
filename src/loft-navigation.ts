import {
  LOFT_ROOMS,
  LOFT_ROOM_ORDER,
  defaultHighlightedWorkId,
  worksForRoom,
  type FramedWork,
  type LoftRoomId,
} from './framed-wall';

export const SWIPE_THRESHOLD_PX = 56;
export const SWIPE_AXIS_RATIO = 1.15;

export type SwipeDirection = 'left' | 'right';

export interface SwipeDelta {
  dx: number;
  dy: number;
}

function assertNever(value: never): never {
  throw new Error(`Unexpected variant: ${String(value)}`);
}

/** Neighbor room for a horizontal swipe or previous/next control. */
export function neighborRoomId(
  roomId: LoftRoomId,
  direction: SwipeDirection,
): LoftRoomId | null {
  const room = LOFT_ROOMS[roomId];
  switch (direction) {
    case 'left':
      return room.leftRoomId;
    case 'right':
      return room.rightRoomId;
    default:
      return assertNever(direction);
  }
}

/**
 * Interprets a pointer drag as a room swipe.
 * Swipe left (negative dx) advances to the next room; swipe right returns.
 */
export function roomIdAfterSwipe(
  roomId: LoftRoomId,
  delta: SwipeDelta,
  thresholdPx: number = SWIPE_THRESHOLD_PX,
): LoftRoomId | null {
  if (Math.abs(delta.dx) < thresholdPx) return null;
  if (Math.abs(delta.dx) < Math.abs(delta.dy) * SWIPE_AXIS_RATIO) return null;
  const direction: SwipeDirection = delta.dx < 0 ? 'right' : 'left';
  return neighborRoomId(roomId, direction);
}

export function roomIndex(roomId: LoftRoomId): number {
  return LOFT_ROOM_ORDER.indexOf(roomId);
}

/** Cycles the highlighted work in the current room. */
export function cycleHighlightedWorkId(
  roomId: LoftRoomId,
  currentWorkId: string,
  step: -1 | 1,
): string {
  const works = worksForRoom(roomId);
  if (works.length === 0) return defaultHighlightedWorkId(roomId);
  const currentIndex = works.findIndex((work) => work.id === currentWorkId);
  const from = currentIndex >= 0 ? currentIndex : 0;
  const nextIndex = (from + step + works.length) % works.length;
  return works[nextIndex].id;
}

export function workById(
  works: readonly FramedWork[],
  workId: string,
): FramedWork | null {
  return works.find((work) => work.id === workId) ?? null;
}
