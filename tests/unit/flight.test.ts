import { describe, expect, it } from 'vitest';
import { catmullRom, Egg, Lander, steerLanders } from '../../src/game/invaders';
import { rel } from '../../src/game/world';
import { tuning } from '../../src/tuning';
import { DEPTH } from '../../src/view/depth';
import { seeded } from './helpers';

describe('the lander path', () => {
  it('passes through the heights it picks', () => {
    expect(catmullRom(5, 10, 40, 7, 0)).toBe(10);
    expect(catmullRom(5, 10, 40, 7, 1)).toBe(40);
  });

  it('follows the spline through its heights, not a wave', () => {
    const random = seeded(4);
    const lander = new Lander();
    lander.spawn(random);
    Object.assign(lander, { vx: 100, knots: [0, 40, 160, -60], leg: 400, along: 0, ox: 0, oy: 0, pvx: 0, pvy: 0 });
    lander.update(1, random);
    // A quarter of the way along the leg from 40 to 160.
    expect(lander.y).toBeCloseTo(catmullRom(0, 40, 160, -60, 0.25), 5);
    lander.update(3, random);
    // Past the end of the leg: the heights shift along and a new one joins the end.
    expect(lander.knots.slice(0, 3)).toEqual([40, 160, -60]);
  });

  it('is smooth: no jumps from one frame to the next', () => {
    const random = seeded(4);
    const lander = new Lander();
    lander.spawn(random);
    let y = lander.y, biggest = 0;
    for (let i = 0; i < 60 * 30; i++) {
      lander.update(1 / 60, random);
      biggest = Math.max(biggest, Math.abs(lander.y - y));
      y = lander.y;
    }
    expect(biggest).toBeLessThan(4);
  });

  it('wanders over a big range of heights, and stays in the sky', () => {
    const random = seeded(9);
    const lander = new Lander();
    lander.spawn(random);
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < 60 * 60; i++) {
      lander.update(1 / 60, random);
      low = Math.min(low, lander.y);
      high = Math.max(high, lander.y);
    }
    const l = tuning.landers;
    expect(high - low).toBeGreaterThan((l.flightHigh - l.flightLow) * 0.6);
    expect(low).toBeGreaterThanOrEqual(-tuning.view.height / 2 + tuning.view.groundHeight + l.minHeight);
    expect(high).toBeLessThanOrEqual(tuning.view.height / 2 - l.topGap);
  });

  it('is not a repeating wave: the same stretch of time never repeats', () => {
    const random = seeded(2);
    const lander = new Lander();
    lander.spawn(random);
    const heights: number[] = [];
    for (let i = 0; i < 60 * 40; i++) {
      lander.update(1 / 60, random);
      if (i % 30 === 0) heights.push(Math.round(lander.y));
    }
    const half = heights.length / 2;
    expect(heights.slice(0, half)).not.toEqual(heights.slice(half));
  });
});

describe('flocking', () => {
  it('pushes two landers apart when they come close, then lets them back onto their paths', () => {
    const random = seeded(6);
    const a = new Lander(), b = new Lander();
    for (const l of [a, b]) {
      l.spawn(random);
      Object.assign(l, { x: 1000, vx: 0, knots: [50, 50, 50, 50] });
    }
    b.x = 1030;
    a.update(0, random);
    b.update(0, random);
    for (let i = 0; i < 60; i++) steerLanders([a, b], [], 1 / 60, random);
    expect(Math.hypot(rel(a.xd, b.xd), a.y - b.y)).toBeGreaterThan(60);
    // Never flung far off its path.
    expect(Math.abs(a.oy)).toBeLessThanOrEqual(tuning.landers.steerReach);
    // Once the other has gone, it eases back onto its path.
    b.alive = false;
    for (let i = 0; i < 180; i++) steerLanders([a, b], [], 1 / 60, random);
    expect(Math.hypot(a.ox, a.oy)).toBeLessThan(5);
  });

  it('steers a lander round an egg', () => {
    const random = seeded(8);
    const lander = new Lander();
    lander.spawn(random);
    Object.assign(lander, { x: 2000, vx: 0, knots: [80, 80, 80, 80] });
    lander.update(0, random);
    const egg = new Egg();
    Object.assign(egg, { alive: true, x: 2000, y: 70 });
    for (let i = 0; i < 60; i++) steerLanders([lander], [[egg]], 1 / 60, random);
    expect(Math.hypot(rel(lander.xd, egg.x), lander.y - egg.y)).toBeGreaterThan(50);
  });
});

describe('nothing passes through anything', () => {
  it('gives every model its own depth, with the pools in separate bands', () => {
    // Each band: its slots, and how deep its model is at its largest, so slots must be at least that far apart.
    const band = (n: number, at: (i: number) => number, deep: number): { slots: number[]; deep: number } => ({ slots: Array.from({ length: n }, (_, i) => at(i)), deep });
    const bands = [
      band(tuning.darts.max, DEPTH.dart, 0.32 * tuning.darts.scale),
      band(tuning.missiles.pool, DEPTH.missile, 0.24 * tuning.missiles.scale),
      band(tuning.eggs.count, DEPTH.egg, 1.8 * tuning.eggs.scale),
      // A man's parachute as it crumples: radius 1.15, spread by 1.3.
      band(tuning.men.count, DEPTH.man, 2 * 1.15 * 1.3 * tuning.men.scale),
      // A lander's ring: radius 0.95 plus its 0.1 thickness.
      band(tuning.landers.count, DEPTH.lander, 2 * 1.05 * tuning.landers.scale),
    ];
    for (const { slots, deep } of bands) for (let i = 1; i < slots.length; i++) expect((slots[i] ?? 0) - (slots[i - 1] ?? 0)).toBeGreaterThanOrEqual(deep);
    // The bands never interleave, allowing for half of each model's depth either side.
    for (let i = 1; i < bands.length; i++) {
      const back = bands[i - 1], front = bands[i];
      if (!back || !front) continue;
      expect(Math.min(...front.slots) - front.deep / 2).toBeGreaterThan(Math.max(...back.slots) + back.deep / 2);
    }
    // The ship, turning, reaches its flame and shield 2.65 model units either way.
    const shipReach = 2.65 * tuning.ship.scale;
    const lastLander = bands[bands.length - 1];
    expect(DEPTH.ship - shipReach).toBeGreaterThan(Math.max(...(lastLander?.slots ?? [])) + (lastLander?.deep ?? 0) / 2);
    expect(DEPTH.beam).toBeGreaterThan(DEPTH.ship + shipReach);
    expect(DEPTH.explosionShards).toBeGreaterThan(DEPTH.beam);
    // All inside what the camera sees.
    // The title letters are extruded forwards from their depth, 0.35 deep at a scale of 100.
    expect(DEPTH.title).toBeGreaterThan(-1500);
    expect(DEPTH.title + 0.35 * 100).toBeLessThan(DEPTH.dart(0) - (bands[0]?.deep ?? 0) / 2);
    expect(DEPTH.flash).toBeLessThan(2500);
  });
});
