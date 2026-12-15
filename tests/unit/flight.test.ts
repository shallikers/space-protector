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

  it('is smooth: no jumps from one frame to the next', () => {
    const random = seeded(4);
    const lander = new Lander(random);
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
    const lander = new Lander(random);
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
    const lander = new Lander(random);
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
    const a = new Lander(random), b = new Lander(random);
    for (const l of [a, b]) {
      l.spawn(random);
      Object.assign(l, { x: 1000, vx: 0, knots: [50, 50, 50, 50] });
    }
    b.x = 1030;
    a.update(0, random);
    b.update(0, random);
    for (let i = 0; i < 60; i++) steerLanders([a, b], [], 1 / 60, random);
    expect(Math.hypot(rel(a.xd, b.xd), a.y - b.y)).toBeGreaterThan(60);
  });

  it('steers a lander round an egg', () => {
    const random = seeded(8);
    const lander = new Lander(random);
    lander.spawn(random);
    Object.assign(lander, { x: 2000, vx: 0, knots: [80, 80, 80, 80] });
    lander.update(0, random);
    const egg = new Egg();
    Object.assign(egg, { alive: true, x: 2000, y: 70 });
    for (let i = 0; i < 60; i++) steerLanders([lander], [egg], 1 / 60, random);
    expect(Math.hypot(rel(lander.xd, egg.x), lander.y - egg.y)).toBeGreaterThan(50);
  });
});

describe('nothing passes through anything', () => {
  it('gives every model its own depth, with the pools in separate bands', () => {
    const slots = [
      ...Array.from({ length: tuning.darts.max }, (_, i) => DEPTH.dart(i)),
      ...Array.from({ length: tuning.eggs.count }, (_, i) => DEPTH.egg(i)),
      ...Array.from({ length: tuning.men.count }, (_, i) => DEPTH.man(i)),
      ...Array.from({ length: tuning.landers.count }, (_, i) => DEPTH.lander(i)),
      DEPTH.ship,
    ].sort((p, q) => p - q);
    for (let i = 1; i < slots.length; i++) expect((slots[i] ?? 0) - (slots[i - 1] ?? 0)).toBeGreaterThanOrEqual(12);
    // All inside what the camera sees.
    expect(slots[0]).toBeGreaterThan(-1500);
    expect(DEPTH.flash).toBeLessThan(2500);
  });
});
