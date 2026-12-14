import { expect, test } from '@playwright/test';

test('the game starts without errors and draws to its canvas', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as Window & { spaceProtector?: { ready: boolean } }).spaceProtector?.ready === true);
  await expect(page.locator('#game')).toBeVisible();
  expect(errors).toEqual([]);
});
