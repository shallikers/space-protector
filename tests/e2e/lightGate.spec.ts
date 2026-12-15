import { expect, type Page, test } from '@playwright/test';

interface Snapshot {
  topBar: string;
  flightModel: string;
  keyLayout: string;
  paused: boolean;
  shipX: number;
  shipY: number;
  shipFacing: number;
  shipScreenPosition: number;
  cameraX: number;
  worldWidth: number;
  windscreen: { x: number; y: number; w: number; h: number };
  radar: { x: number; y: number; w: number; h: number };
  viewAspect: number;
}

type TestWindow = Window & { spaceProtector?: { ready: boolean; snapshot: () => Snapshot } };

async function open(page: Page, query = ''): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`/${query}`);
  await page.waitForFunction(() => (window as TestWindow).spaceProtector?.ready === true);
  return errors;
}

function snapshot(page: Page): Promise<Snapshot> {
  return page.evaluate(() => (window as TestWindow).spaceProtector!.snapshot());
}

/** Holds a key for a while, as a player would. */
async function hold(page: Page, key: string, ms: number): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
}

test('the game starts without errors and draws to its canvas', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('#game')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the top bar switches live, and the radar stays in proportion with the windscreen', async ({ page }) => {
  const errors = await open(page);
  const before = await snapshot(page);
  expect(before.topBar).toBe('overlay');
  await expect(page.locator('.strip-title')).toHaveCount(0);

  await page.keyboard.press('KeyB');
  await expect.poll(async () => (await snapshot(page)).topBar).toBe('panel');
  const after = await snapshot(page);
  await expect(page.locator('.strip-title')).toBeVisible();
  expect(after.windscreen.y).toBeGreaterThan(before.windscreen.y);

  for (const s of [before, after]) {
    expect(s.radar.w / s.radar.h).toBeCloseTo(5 * s.viewAspect, 3);
  }
  expect(errors).toEqual([]);
});

test('a short flight with the Planetoid keys: thrust, reverse and the camera sweep', async ({ page }) => {
  const errors = await open(page);
  const start = await snapshot(page);
  expect(start.shipScreenPosition).toBeLessThan(0.4);

  await hold(page, 'Shift', 700);
  const moved = await snapshot(page);
  const travelled = (moved.shipX - start.shipX + moved.worldWidth) % moved.worldWidth;
  expect(travelled).toBeGreaterThan(3);

  await page.keyboard.press('Space');
  await page.waitForTimeout(1800);
  const reversed = await snapshot(page);
  expect(reversed.shipFacing).toBe(-1);
  // The view has swept across: the ship now sits towards the right, facing left.
  expect(reversed.shipScreenPosition).toBeGreaterThan(0.6);

  await hold(page, 'KeyA', 400);
  expect((await snapshot(page)).shipY).toBeGreaterThan(reversed.shipY);
  expect(errors).toEqual([]);
});

test('the arrow keys and the Classic flight model, switched live', async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press('KeyK');
  await page.keyboard.press('KeyF');
  await expect.poll(async () => (await snapshot(page)).keyLayout).toBe('arrows');
  expect((await snapshot(page)).flightModel).toBe('classic');

  // With no keys held, the Classic ship comes to rest.
  await page.waitForTimeout(1200);
  const resting = await snapshot(page);
  await page.waitForTimeout(300);
  expect((await snapshot(page)).shipX).toBeCloseTo(resting.shipX, 3);

  // Pressing the opposite arrow turns the ship round and flies that way.
  await hold(page, 'ArrowLeft', 600);
  const after = await snapshot(page);
  expect(after.shipFacing).toBe(-1);
  const travelled = (resting.shipX - after.shipX + after.worldWidth) % after.worldWidth;
  expect(travelled).toBeGreaterThan(1);
  expect(errors).toEqual([]);
});

test('the ship flies right round the world and across the join without errors', async ({ page }) => {
  const errors = await open(page);
  let wrapped = false;
  let previous = (await snapshot(page)).shipX;
  await page.keyboard.down('Shift');
  for (let i = 0; i < 40 && !wrapped; i++) {
    await page.waitForTimeout(200);
    const now = (await snapshot(page)).shipX;
    if (now < previous) wrapped = true;
    previous = now;
  }
  await page.keyboard.up('Shift');
  expect(wrapped).toBe(true);
  expect(errors).toEqual([]);
});
