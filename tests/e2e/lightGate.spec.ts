import { expect, type Page, test } from '@playwright/test';

interface Snapshot {
  mode: 'splash' | 'home' | 'play' | 'over';
  menu: number;
  menuItems: string[];
  theme: string;
  themeName: string;
  themeNote: number;
  flightModel: string;
  keyLayout: string;
  level: number;
  score: number;
  shipX: number;
  shipY: number;
  cameraX: number;
  worldWidth: number;
  landersAlive: number;
  mutants: number;
  missilesInFlight: number;
  ships: number;
  bombs: number;
  shipAlive: boolean;
  menDropping: number;
  menAlive: number;
  menCarried: number;
  menCaught: number;
  frames: number;
  stageScale: number;
}

type TestWindow = Window & { spaceProtector?: { ready: boolean; snapshot: () => Snapshot; ram?: () => void; missile?: () => void; abduct?: () => void; rescue?: () => void; mutant?: () => void; extra?: () => void } };

/** The title menu's items, in design pixels: the first sits at y 378, then every 40. */
const MENU_ITEM = (i: number): { x: number; y: number } => ({ x: 640, y: 390 + i * 40 });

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

async function waitForMode(page: Page, mode: Snapshot['mode'], timeout = 8000): Promise<void> {
  await expect.poll(async () => (await snapshot(page)).mode, { timeout }).toBe(mode);
}

/** Turns a point on the 1280 by 720 design stage into a point on the page. */
async function pagePoint(page: Page, x: number, y: number): Promise<{ x: number; y: number }> {
  const box = await page.locator('#stage').boundingBox();
  if (!box) throw new Error('The stage is not on the page');
  return { x: box.x + (x / 1280) * box.width, y: box.y + (y / 720) * box.height };
}

/** Holds a key for a while, as a player would. */
async function hold(page: Page, key: string, ms: number): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
}

test('the game starts without errors and keeps drawing frames', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('#stage canvas')).toHaveCount(7);
  const first = (await snapshot(page)).frames;
  await page.waitForTimeout(500);
  expect((await snapshot(page)).frames).toBeGreaterThan(first);
  expect(errors).toEqual([]);
});

test('the splash screen gives way to the title screen and its menu', async ({ page }) => {
  const errors = await open(page);
  expect((await snapshot(page)).mode).toBe('splash');
  await waitForMode(page, 'home');
  const home = await snapshot(page);
  expect(home.menuItems).toEqual(['START', 'FLIGHT - PLANETOID', 'KEYS - PLANETOID']);
  expect(home.theme).toBe('valley');
  expect(errors).toEqual([]);
});

test('a short game: start, fly, fire, smart bomb, then home', async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press('KeyX');
  await waitForMode(page, 'home');
  await page.keyboard.press('Enter');
  await waitForMode(page, 'play');
  const start = await snapshot(page);
  expect(start.theme).toBe('valley');
  expect(start.level).toBe(1);
  expect(start.landersAlive).toBeGreaterThan(0);
  // The men parachute in, and are all down before long.
  expect(start.menDropping).toBeGreaterThan(0);
  await expect.poll(async () => (await snapshot(page)).menDropping, { timeout: 8000 }).toBe(0);

  // Wait out the fly-in, then thrust, climb, fire and turn round.
  await page.waitForTimeout(1400);
  await hold(page, 'ShiftLeft', 600);
  await hold(page, 'KeyA', 300);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
  }
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(1800);
  const flown = await snapshot(page);
  expect(flown.shipX).not.toBeCloseTo(start.shipX, 0);

  // T steps the theme in play.
  await page.keyboard.press('KeyT');
  await expect.poll(async () => (await snapshot(page)).theme).toBe('ocean');

  await page.keyboard.press('Escape');
  await waitForMode(page, 'home');
  expect(errors).toEqual([]);
});

test('a missile hits the ship and an invader rams it: the next ship flies in, and after the last comes GAME OVER', async ({ page }) => {
  // A long test: it loses four ships and waits out GAME OVER, so it gets more time on a slow test machine.
  test.slow();
  const errors = await open(page, '?test');
  await page.keyboard.press('KeyX');
  await waitForMode(page, 'home');
  await page.keyboard.press('Enter');
  await waitForMode(page, 'play');
  expect((await snapshot(page)).ships).toBe(3);

  // A missile flies into the ship and costs a life.
  await page.evaluate(() => (window as TestWindow).spaceProtector?.missile?.());
  expect((await snapshot(page)).missilesInFlight).toBeGreaterThan(0);
  await expect.poll(async () => (await snapshot(page)).shipAlive, { timeout: 3000 }).toBe(false);
  expect((await snapshot(page)).ships).toBe(2);
  await expect.poll(async () => (await snapshot(page)).shipAlive, { timeout: 15000 }).toBe(true);

  const ram = (): Promise<void> => page.evaluate(() => (window as TestWindow).spaceProtector?.ram?.());
  await ram();
  const lost = await snapshot(page);
  expect(lost.shipAlive).toBe(false);
  expect(lost.ships).toBe(1);
  await expect.poll(async () => (await snapshot(page)).shipAlive, { timeout: 15000 }).toBe(true);

  // A new biome's extra ship, then lose them all.
  await page.evaluate(() => (window as TestWindow).spaceProtector?.extra?.());
  expect((await snapshot(page)).ships).toBe(2);
  for (let i = 0; i < 2; i++) {
    await expect.poll(async () => (await snapshot(page)).shipAlive, { timeout: 15000 }).toBe(true);
    await ram();
  }
  await waitForMode(page, 'over');
  // GAME OVER shows for a set time in game time, which runs slower than real time on a slow test machine.
  await waitForMode(page, 'home', 20000);
  expect(errors).toEqual([]);
});

test('a lander takes a man and carries him up; shot, it drops him, and the ship catches him', async ({ page }) => {
  const errors = await open(page, '?test');
  await page.keyboard.press('KeyX');
  await waitForMode(page, 'home');
  await page.keyboard.press('Enter');
  await waitForMode(page, 'play');
  // Wait for the men to land, then put a lander over one.
  await expect.poll(async () => (await snapshot(page)).menDropping, { timeout: 15000 }).toBe(0);
  expect((await snapshot(page)).menAlive).toBe(10);
  await page.evaluate(() => (window as TestWindow).spaceProtector?.abduct?.());
  await expect.poll(async () => (await snapshot(page)).menCarried, { timeout: 10000 }).toBeGreaterThan(0);
  const score = (await snapshot(page)).score;
  // The rescue only acts while the ship is flying, so it is tried until the catch is made.
  await expect
    .poll(async () => {
      await page.evaluate(() => (window as TestWindow).spaceProtector?.rescue?.());
      return (await snapshot(page)).menCaught;
    }, { timeout: 15000 })
    .toBe(1);
  expect((await snapshot(page)).score).toBeGreaterThan(score);
  expect(errors).toEqual([]);
});

test('a mutant hunts the ship down and rams it', async ({ page }) => {
  const errors = await open(page, '?test');
  await page.keyboard.press('KeyX');
  await waitForMode(page, 'home');
  await page.keyboard.press('Enter');
  await waitForMode(page, 'play');
  await expect.poll(async () => (await snapshot(page)).shipAlive, { timeout: 8000 }).toBe(true);
  await page.waitForTimeout(2500);
  await page.evaluate(() => (window as TestWindow).spaceProtector?.mutant?.());
  expect((await snapshot(page)).mutants).toBe(1);
  await expect.poll(async () => (await snapshot(page)).shipAlive, { timeout: 8000 }).toBe(false);
  expect((await snapshot(page)).mutants).toBe(0);
  expect(errors).toEqual([]);
});

test('the published game has no test hooks', async ({ page }) => {
  const errors = await open(page);
  expect(await page.evaluate(() => typeof (window as TestWindow).spaceProtector?.ram)).toBe('undefined');
  expect(errors).toEqual([]);
});

test('the flight model and keys can be switched from the menu', async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press('KeyX');
  await waitForMode(page, 'home');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await snapshot(page)).keyLayout).toBe('arrows');
  expect((await snapshot(page)).flightModel).toBe('classic');
  expect(errors).toEqual([]);
});

test('the theme name shows in test mode, and never in the published game', async ({ page }) => {
  const errors = await open(page, '?test');
  await waitForMode(page, 'home');
  await page.keyboard.press('KeyT');
  await expect.poll(async () => (await snapshot(page)).theme).toBe('ocean');
  expect((await snapshot(page)).themeNote).toBeGreaterThan(0);
  // The published game, with no ?test, steps the theme but never shows its name.
  errors.push(...(await open(page)));
  await waitForMode(page, 'home');
  await page.keyboard.press('KeyT');
  await expect.poll(async () => (await snapshot(page)).theme).toBe('ocean');
  expect((await snapshot(page)).themeNote).toBe(0);
  expect(errors).toEqual([]);
});

test.describe('on a phone, held sideways', () => {
  test.use({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true });

  test('tapping the title menu acts on it, and tapping elsewhere steps the theme', async ({ page }) => {
    const errors = await open(page);
    // The stage scales down to fit the phone's screen, and all of it is on the screen.
    expect((await snapshot(page)).stageScale).toBeCloseTo(412 / 720, 2);
    const box = await page.locator('#stage').boundingBox();
    if (!box) throw new Error('The stage is not on the page');
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(-0.5);
    expect(box.x + box.width).toBeLessThanOrEqual(915.5);
    expect(box.y + box.height).toBeLessThanOrEqual(412.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(915);

    // A tap skips the splash screen.
    const blank = await pagePoint(page, 640, 120);
    await page.touchscreen.tap(blank.x, blank.y);
    await waitForMode(page, 'home');

    // Tapping away from the menu steps to the next theme. The published game never shows its name.
    await page.touchscreen.tap(blank.x, blank.y);
    await expect.poll(async () => (await snapshot(page)).theme).toBe('ocean');
    const stepped = await snapshot(page);
    expect(stepped.themeName).toBe('Alien Ocean');
    expect(stepped.themeNote).toBe(0);
    // A tap on the black side bar, off the stage, steps the theme too.
    await page.touchscreen.tap(box.x / 2, 200);
    await expect.poll(async () => (await snapshot(page)).theme).toBe('glass');

    // Tapping a menu item selects it and acts on it, like Enter.
    const flight = await pagePoint(page, MENU_ITEM(1).x, MENU_ITEM(1).y);
    await page.touchscreen.tap(flight.x, flight.y);
    await expect.poll(async () => (await snapshot(page)).flightModel).toBe('classic');
    const after = await snapshot(page);
    expect(after.menu).toBe(1);
    expect(after.mode).toBe('home');
    expect(after.theme).toBe('glass');

    const keys = await pagePoint(page, MENU_ITEM(2).x, MENU_ITEM(2).y);
    await page.touchscreen.tap(keys.x, keys.y);
    await expect.poll(async () => (await snapshot(page)).keyLayout).toBe('arrows');

    // START begins a game, in Green Valley.
    const startItem = await pagePoint(page, MENU_ITEM(0).x, MENU_ITEM(0).y);
    await page.touchscreen.tap(startItem.x, startItem.y);
    await waitForMode(page, 'play');
    expect((await snapshot(page)).theme).toBe('valley');

    // In play, a tap anywhere steps the theme.
    await page.touchscreen.tap(blank.x, blank.y);
    await expect.poll(async () => (await snapshot(page)).theme).toBe('ocean');
    expect((await snapshot(page)).mode).toBe('play');
    expect(errors).toEqual([]);
  });
});
