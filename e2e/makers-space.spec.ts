import { test, expect } from '@playwright/test';

test.describe('Work framed wall', () => {
  test('shows a quiet empty wall with no placeholder artwork', async ({ page }) => {
    await page.goto('/');
    const wall = page.getByTestId('framed-wall');
    await expect(wall).toBeVisible();
    await expect(wall).toHaveAttribute('data-ground', 'grain-paper');
    await expect(page.getByTestId('framed-wall-empty')).toHaveText(
      /the framed work is being photographed/i,
    );
    await expect(page.getByTestId('framed-piece')).toHaveCount(0);
    await expect(page.getByTestId('makers-seat')).toHaveCount(0);
    await expect(page.locator('.framed-wall img')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /cart|checkout|buy/i })).toHaveCount(0);
    await expect(page.getByText(/\$\d|add to cart|checkout/i)).toHaveCount(0);

    const ground = await wall.evaluate((node) => getComputedStyle(node).backgroundColor);
    expect(ground).toBe('rgb(244, 239, 230)');
  });

  test('keeps the empty wall readable at phone width', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const wall = page.getByTestId('framed-wall');
    await expect(wall).toBeVisible();
    await expect(page.getByTestId('framed-wall-empty')).toBeVisible();
    await expect(page.getByTestId('framed-piece')).toHaveCount(0);
    const box = await wall.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.width).toBeGreaterThan(300);
    expect(box!.height).toBeGreaterThan(240);
  });

  test('Portfolio stays the published contact sheet', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /^portfolio$/i }).click();
    await expect(page.getByRole('region', { name: /portfolio/i })).toBeVisible();
    await expect(page.getByTestId('framed-wall')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /open photo/i }).first()).toBeVisible();
    expect(await page.getByRole('button', { name: /open photo/i }).count()).toBeGreaterThan(7);
  });
});
