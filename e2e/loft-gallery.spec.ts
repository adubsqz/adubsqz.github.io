import { expect, test, type Page } from '@playwright/test';

async function holdArrowUntilRoom(page: Page, key: string, roomId: string) {
  const gallery = page.getByTestId('loft-gallery');
  await page.keyboard.down(key);
  await expect(gallery).toHaveAttribute('data-room', roomId, { timeout: 8000 });
  await page.keyboard.up(key);
}

test.describe('walkable HD-2D Living Room, Gallery, Bedroom, and Reading Room', () => {
  test('walks room-to-room with arrows, watermarked works, lighting, finishes, and Room Scale preview', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');

    const gallery = page.getByTestId('loft-gallery');
    await expect(gallery).toBeVisible();
    await expect(gallery).toHaveAttribute('data-ground', 'grain-paper');
    await expect(gallery).toHaveAttribute('data-room', 'living');
    await expect(page.getByTestId('loft-framed-work')).toHaveCount(4);
    await expect(page.getByTestId('loft-trainer')).toBeVisible();
    await expect(page.getByTestId('framed-water-stamp')).toHaveCount(4);

    // Spawn is in the Living Room center hall: down enters the Bedroom
    await holdArrowUntilRoom(page, 'ArrowDown', 'bedroom');
    await expect(page.getByTestId('loft-framed-work')).toHaveCount(4);

    // Bedroom arrival is on the back hall: up returns to the Living Room
    await holdArrowUntilRoom(page, 'ArrowUp', 'living');

    // Right edge of the Living Room enters the Gallery
    await holdArrowUntilRoom(page, 'ArrowRight', 'gallery');
    await expect(page.getByTestId('loft-framed-work')).toHaveCount(4);

    // Left edge of the Gallery returns to the Living Room
    await holdArrowUntilRoom(page, 'ArrowLeft', 'living');

    // Re-enter Gallery, walk into the center hall, then down into the Reading Room
    await holdArrowUntilRoom(page, 'ArrowRight', 'gallery');
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(1600);
    await page.keyboard.up('ArrowRight');
    await holdArrowUntilRoom(page, 'ArrowDown', 'reading');
    await expect(page.getByTestId('loft-framed-work')).toHaveCount(4);

    // Reading Room arrival is on the back hall: left enters the Bedroom
    await holdArrowUntilRoom(page, 'ArrowLeft', 'bedroom');

    // Bedroom right edge returns to the Reading Room; walk to the hall, then up to Gallery
    await holdArrowUntilRoom(page, 'ArrowRight', 'reading');
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(1600);
    await page.keyboard.up('ArrowRight');
    await holdArrowUntilRoom(page, 'ArrowUp', 'gallery');

    await page.getByTestId('lighting-toggle-evening').click();
    await expect(gallery).toHaveAttribute('data-lighting', 'evening');
    await page.getByTestId('lighting-toggle-golden-hour').click();
    await expect(gallery).toHaveAttribute('data-lighting', 'golden-hour');

    await page.getByTestId('finish-toggle-matte-black').click();
    await expect(gallery).toHaveAttribute('data-finish', 'matte-black');
    await page.getByTestId('finish-toggle-gold').click();
    await expect(gallery).toHaveAttribute('data-finish', 'gold');

    await page.getByTestId('loft-framed-work').nth(2).click();
    const dialog = page.getByTestId('loft-inspect-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('inspect-dimensions')).toContainText('30″ × 12″');
    await expect(dialog.getByTestId('inspect-format')).toContainText('Triptych');

    await dialog.getByTestId('room-scale-toggle').click();
    await expect(dialog.getByTestId('room-scale-stage')).toBeVisible();
    await expect(dialog.getByTestId('room-scale-frame')).toBeVisible();

    await dialog.getByTestId('inspect-buy-now').click();
    await expect(page.getByRole('dialog', { name: /request a print quote/i })).toBeVisible();
  });

  test('works cleanly on mobile viewport without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await expect(page.getByTestId('loft-gallery')).toBeVisible();
    await expect(page.getByTestId('loft-framed-work')).toHaveCount(4);
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);

    await page.getByTestId('loft-framed-work').first().click();
    const dialog = page.getByTestId('loft-inspect-dialog');
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(8);
    expect(box!.x + box!.width).toBeLessThanOrEqual(390 - 8);
  });
});
