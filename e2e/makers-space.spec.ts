import { expect, test } from '@playwright/test';

/**
 * Seven Card Horseshoe e2e superseded on develop by the interactive
 * HD-2D industrial loft gallery — see e2e/loft-gallery.spec.ts.
 */
test.describe('makers space horseshoe (superseded on develop)', () => {
  test.skip(true, 'Replaced by walkable HD-2D industrial loft gallery on develop');

  test('placeholder so the file stays import-safe', () => {
    expect(true).toBe(true);
  });
});
