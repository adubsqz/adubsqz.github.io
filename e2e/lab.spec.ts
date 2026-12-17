import { test, expect } from '@playwright/test';
import { waitForLabMeltSettled } from './labNav';

test.describe('lab', () => {
  test('melts into the suitcase notebook and returns to Work', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('button', { name: /^lab$/i })).toBeVisible();
    await expect(page.getByLabel(/password/i)).toHaveCount(0);

    await page.getByRole('button', { name: /^lab$/i }).click();
    await expect(page.getByRole('button', { name: /^lab$/i })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('lab-view')).toBeVisible({ timeout: 5000 });
    await waitForLabMeltSettled(page);
    await expect(page.getByTestId('lab-post-suitcase-speaker')).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: /^lab$/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /suitcase speaker/i })).toBeVisible();
    await expect(page.locator('[data-status="under-construction"]')).toHaveText('Under construction');
    await expect(page.getByText(/Experiments · non-photo/i)).toBeVisible();
    await expect(page.getByTestId('makers-space')).toHaveCount(0);

    await page.getByRole('button', { name: 'adubsqz' }).click();
    await expect(page.getByRole('button', { name: /^work$/i })).toHaveAttribute('aria-pressed', 'true');
    await waitForLabMeltSettled(page);
    await expect(page.getByTestId('makers-seat')).toHaveCount(7);
    await expect(page.getByTestId('lab-view')).toHaveCount(0);
  });

  test('lab notebook stays usable on a phone viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await page.getByRole('button', { name: /^lab$/i }).click();
    await expect(page.getByTestId('lab-view')).toBeVisible({ timeout: 5000 });
    await waitForLabMeltSettled(page);
    await expect(page.getByTestId('lab-post-suitcase-speaker')).toBeInViewport();
    await expect(page.getByRole('button', { name: /^lab$/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /^work$/i })).toBeVisible();
  });

  test('respects reduced motion when opening Lab', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    await page.getByRole('button', { name: /^lab$/i }).click();
    await expect(page.getByTestId('lab-view')).toBeVisible({ timeout: 2000 });
    await waitForLabMeltSettled(page);
    await expect(page.getByTestId('lab-post-suitcase-speaker')).toBeVisible();
  });
});
