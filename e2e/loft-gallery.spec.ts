import { expect, test } from '@playwright/test';

test.describe('swipeable pixel-art Blue Living Room, Two-Story Loft, and Yellow Chair Room', () => {
  test('swipes room-to-room, highlights a work, and opens inspect with finishes and Room Scale', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');

    const gallery = page.getByTestId('loft-gallery');
    await expect(gallery).toBeVisible();
    await expect(gallery).toHaveAttribute('data-ground', 'grain-paper');
    await expect(gallery).toHaveAttribute('data-room', 'blue-living');
    await expect(page.getByTestId('loft-framed-work')).toHaveCount(8);
    await expect(page.getByTestId('loft-trainer')).toHaveCount(0);
    await expect(page.getByTestId('framed-water-stamp')).toHaveCount(8);
    await expect(page.getByRole('navigation', { name: /rooms/i })).toHaveCount(0);
    await expect(page.getByText(/window light/i)).toHaveCount(0);
    await expect(page.getByTestId('lighting-toggle-evening')).toHaveCount(0);
    await expect(page.getByTestId('finish-toggle-matte-black')).toHaveCount(0);
    await expect(page.getByTestId('work-quick-jump-1')).toHaveCount(0);

    await page.keyboard.press('ArrowRight');
    await expect(gallery).toHaveAttribute('data-room', 'two-story-loft');
    await expect(page.getByTestId('loft-framed-work')).toHaveCount(8);

    await page.getByTestId('room-next-btn').click();
    await expect(gallery).toHaveAttribute('data-room', 'yellow-chair');
    await expect(page.getByTestId('loft-framed-work')).toHaveCount(7);
    await expect(page.getByRole('img', { name: /hi-fi stereo/i })).toBeVisible();

    await page.getByTestId('room-prev-btn').click();
    await expect(gallery).toHaveAttribute('data-room', 'two-story-loft');

    const stage = page.getByTestId('loft-stage');
    const box = await stage.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width * 0.7, box!.y + box!.height * 0.55);
    await page.mouse.down();
    await page.mouse.move(box!.x + box!.width * 0.28, box!.y + box!.height * 0.55, { steps: 8 });
    await page.mouse.up();
    await expect(gallery).toHaveAttribute('data-room', 'yellow-chair');

    const secondWork = page.getByTestId('loft-framed-work').nth(1);
    await secondWork.click();
    await expect(secondWork).toHaveAttribute('data-highlighted', 'true');
    await secondWork.click();
    const dialog = page.getByTestId('loft-inspect-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('inspect-dimensions')).toContainText('12″ × 16″');
    await expect(dialog.getByTestId('inspect-format')).toContainText('Singular');
    await expect(dialog.getByText(/yellow chair room · wall/i)).toHaveCount(0);
    await expect(dialog.getByTestId('inspect-buy-now')).toHaveCount(0);
    await expect(dialog.getByText(/acrylic/i)).toHaveCount(0);
    await expect(dialog.getByText(/adubsqz@gmail\.com/i)).toHaveCount(0);
    await expect(dialog.getByTestId('inspect-finish-matte-black')).toBeVisible();
    await expect(dialog.getByTestId('inspect-finish-studio-white')).toBeVisible();
    await expect(dialog.getByTestId('inspect-contact-me')).toContainText(/contact me to purchase/i);

    const dialogBox = await dialog.boundingBox();
    expect(dialogBox).not.toBeNull();
    expect(dialogBox!.width).toBeGreaterThan(900);

    await dialog.getByTestId('inspect-finish-studio-white').click();
    await expect(gallery).toHaveAttribute('data-finish', 'studio-white');

    await dialog.getByTestId('room-scale-toggle').click();
    await expect(dialog.getByTestId('room-scale-stage')).toBeVisible();
    await expect(dialog.getByTestId('room-scale-frame')).toBeVisible();
  });

  test('works cleanly on mobile viewport without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await expect(page.getByTestId('loft-gallery')).toBeVisible();
    await expect(page.getByTestId('loft-framed-work')).toHaveCount(8);
    await expect(page.getByTestId('loft-trainer')).toHaveCount(0);
    await expect(page.getByText(/window light/i)).toHaveCount(0);
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);

    await page.getByTestId('room-next-btn').click();
    await expect(page.getByTestId('loft-gallery')).toHaveAttribute('data-room', 'two-story-loft');

    await page.getByTestId('hud-inspect-btn').click();
    const dialog = page.getByTestId('loft-inspect-dialog');
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(4);
    expect(box!.x + box!.width).toBeLessThanOrEqual(390 - 4);
    await expect(dialog.getByTestId('inspect-contact-me')).toContainText(/contact me to purchase/i);
  });
});
