import { expect, test } from '@playwright/test';

test.describe('walkable HD-2D House, Gallery, and Mercantile rooms', () => {
  test('walks room-to-room across Gallery, House, and Mercantile with watermarked works, lighting, finishes, and Room Scale preview', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');

    const gallery = page.getByTestId('loft-gallery');
    await expect(gallery).toBeVisible();
    await expect(gallery).toHaveAttribute('data-ground', 'grain-paper');
    await expect(gallery).toHaveAttribute('data-room', 'gallery');
    await expect(page.getByTestId('loft-framed-work')).toHaveCount(4);
    await expect(page.getByTestId('loft-trainer')).toBeVisible();
    await expect(page.getByTestId('framed-water-stamp')).toHaveCount(6);

    // Click the left doorway mat to walk from The Gallery into The House
    await page.getByTestId('room-doorway-left').click();
    await expect(gallery).toHaveAttribute('data-room', 'house', { timeout: 6000 });
    await expect(page.getByTestId('loft-framed-work')).toHaveCount(4);

    // Hop to The Mercantile via floor-plan tab and verify its 4 prints
    await page.getByTestId('room-tab-mercantile').click();
    await expect(gallery).toHaveAttribute('data-room', 'mercantile');
    await expect(page.getByTestId('loft-framed-work')).toHaveCount(4);

    // Return to The Gallery
    await page.getByTestId('room-tab-gallery').click();
    await expect(gallery).toHaveAttribute('data-room', 'gallery');

    // Toggle time-of-day window lighting
    await page.getByTestId('lighting-toggle-evening').click();
    await expect(gallery).toHaveAttribute('data-lighting', 'evening');
    await page.getByTestId('lighting-toggle-golden-hour').click();
    await expect(gallery).toHaveAttribute('data-lighting', 'golden-hour');

    // Toggle frame finishes
    await page.getByTestId('finish-toggle-matte-black').click();
    await expect(gallery).toHaveAttribute('data-finish', 'matte-black');
    await page.getByTestId('finish-toggle-gold').click();
    await expect(gallery).toHaveAttribute('data-finish', 'gold');

    // Walk left via keyboard and verify trainer responds
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(180);
    await page.keyboard.up('ArrowLeft');
    await expect(page.getByTestId('loft-trainer')).toHaveAttribute('data-direction', 'left');

    // Click the Blue Triptych to open the RPG inspect panel & toggle 84" sofa Room Scale
    await page.getByTestId('loft-framed-work').nth(2).click();
    const dialog = page.getByTestId('loft-inspect-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('inspect-dimensions')).toContainText('30″ × 12″');
    await expect(dialog.getByTestId('inspect-format')).toContainText('Triptych');

    await dialog.getByTestId('room-scale-toggle').click();
    await expect(dialog.getByTestId('room-scale-stage')).toBeVisible();
    await expect(dialog.getByTestId('room-scale-frame')).toBeVisible();

    // Buy now falls back to print quote inquiry modal (no on-site cart/checkout)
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

    // Tap a framed work directly on mobile
    await page.getByTestId('loft-framed-work').first().click();
    await expect(page.getByTestId('loft-inspect-dialog')).toBeVisible();
  });
});
