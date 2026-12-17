import { expect, type Page } from '@playwright/test';

/** Wait until the Lab melt is done so the next nav click is not racing GSAP. */
export async function waitForLabMeltSettled(page: Page): Promise<void> {
  const nav = page.getByRole('navigation', { name: 'Site' });
  await expect(nav).toBeVisible();
  await expect.poll(async () => nav.getAttribute('aria-busy')).toBeNull();
}
