import { describe, expect, it } from 'vitest';
import { formatLabDate, LAB_POSTS, labStatusLabel, type LabPostStatus } from './posts';

describe('lab posts', () => {
  it('seeds the suitcase speaker under construction', () => {
    const seed = LAB_POSTS.find((post) => post.slug === 'suitcase-speaker');
    expect(seed).toBeTruthy();
    expect(seed?.status).toBe('under-construction');
    expect(seed?.title.toLowerCase()).toMatch(/suitcase/);
    expect(seed?.body.length).toBeGreaterThan(0);
    expect(LAB_POSTS[0]?.slug).toBe('suitcase-speaker');
  });

  it('labels every known status for the notebook header', () => {
    const statuses: LabPostStatus[] = ['under-construction', 'notes', 'shipped'];
    expect(statuses.map(labStatusLabel)).toEqual(['Under construction', 'Notes', 'Shipped']);
    expect(labStatusLabel('archived' as LabPostStatus)).toBe('archived');
  });

  it('formats ISO dates without shifting the calendar day', () => {
    expect(formatLabDate('2026-04-17')).toBe('Apr 17, 2026');
    expect(formatLabDate('not-a-date')).toBe('not-a-date');
    expect(formatLabDate('2026-00-01')).toBe('2026-00-01');
  });
});
