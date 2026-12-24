import { describe, expect, it } from 'vitest';
import {
  MAKERS_SPACE_EPOCH,
  makersSpaceDayNumber,
  sheetUrl,
  stillLifeUrl,
  todaysMakersSpaceSeats,
} from './makers-space-day';
import { DAY1_SEATS } from './makers-space-day1';

describe('makers-space day window', () => {
  it('treats the Denver epoch as day 1', () => {
    expect(MAKERS_SPACE_EPOCH).toBe('2026-11-05');
    expect(makersSpaceDayNumber(new Date('2026-11-05T18:00:00-07:00'))).toBe(1);
    expect(todaysMakersSpaceSeats(new Date('2026-11-05T18:00:00-07:00'))).toEqual([...DAY1_SEATS]);
    // Day after epoch is day 2 (not still the opening horseshoe)
    expect(makersSpaceDayNumber(new Date('2026-11-06T12:00:00-07:00'))).toBe(2);
  });

  it('builds still-life URLs under /photos/still-life/', () => {
    expect(stillLifeUrl('color/driftwood-in-the-wash.jpg')).toBe(
      '/photos/still-life/color/driftwood-in-the-wash.jpg?v=makers-1',
    );
  });

  it('builds sheet thumb URLs under /photos/sheet/', () => {
    expect(sheetUrl('color/driftwood-in-the-wash.jpg')).toBe(
      '/photos/sheet/color/driftwood-in-the-wash.jpg?v=makers-1',
    );
  });

  it('maps manifest .JPG still paths onto lowercase sheet .jpg thumbs', () => {
    expect(sheetUrl('color/30570018.JPG')).toBe(
      '/photos/sheet/color/30570018.jpg?v=makers-1',
    );
    expect(sheetUrl('/bw/30570009-loam.JPG')).toBe(
      '/photos/sheet/bw/30570009-loam.jpg?v=makers-1',
    );
  });
});
