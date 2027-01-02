import { describe, expect, it } from 'vitest';
import { defaultHighlightedWorkId, worksForRoom } from './framed-wall';
import {
  SWIPE_THRESHOLD_PX,
  cycleHighlightedWorkId,
  neighborRoomId,
  roomIdAfterSwipe,
  roomIndex,
  workById,
} from './loft-navigation';

describe('loft-navigation swipe rooms and highlight cycling', () => {
  it('connects the three rooms left-to-right and stops at the ends', () => {
    expect(neighborRoomId('blue-living', 'left')).toBeNull();
    expect(neighborRoomId('blue-living', 'right')).toBe('two-story-loft');
    expect(neighborRoomId('two-story-loft', 'left')).toBe('blue-living');
    expect(neighborRoomId('two-story-loft', 'right')).toBe('yellow-chair');
    expect(neighborRoomId('yellow-chair', 'left')).toBe('two-story-loft');
    expect(neighborRoomId('yellow-chair', 'right')).toBeNull();
    expect(roomIndex('blue-living')).toBe(0);
    expect(roomIndex('yellow-chair')).toBe(2);
  });

  it('treats a horizontal drag past the threshold as a room swipe', () => {
    expect(
      roomIdAfterSwipe('blue-living', { dx: -(SWIPE_THRESHOLD_PX + 8), dy: 4 }),
    ).toBe('two-story-loft');
    expect(
      roomIdAfterSwipe('two-story-loft', { dx: SWIPE_THRESHOLD_PX + 8, dy: -6 }),
    ).toBe('blue-living');
    expect(roomIdAfterSwipe('blue-living', { dx: -20, dy: 2 })).toBeNull();
    expect(roomIdAfterSwipe('blue-living', { dx: -80, dy: 90 })).toBeNull();
    expect(roomIdAfterSwipe('yellow-chair', { dx: -80, dy: 0 })).toBeNull();
  });

  it('cycles the highlighted work inside the current room', () => {
    const roomId = 'yellow-chair';
    const works = worksForRoom(roomId);
    const first = defaultHighlightedWorkId(roomId);
    expect(first).toBe(works[0].id);
    const second = cycleHighlightedWorkId(roomId, first, 1);
    expect(second).toBe(works[1].id);
    expect(cycleHighlightedWorkId(roomId, works[works.length - 1].id, 1)).toBe(works[0].id);
    expect(cycleHighlightedWorkId(roomId, works[0].id, -1)).toBe(works[works.length - 1].id);
    expect(workById(works, second)?.title).toBe(works[1].title);
    expect(workById(works, 'missing')).toBeNull();
  });
});
