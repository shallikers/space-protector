import { describe, expect, it } from 'vitest';
import { FrameClock } from '../../src/core/frameClock';

/** A steady 60 Hz screen whose reported frame times wobble by up to ±2 ms. */
function wobbly(n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(1 / 60 + (i % 2 === 0 ? 0.002 : -0.002) * ((i % 5) / 4));
  return out;
}

describe('FrameClock', () => {
  it('evens out a wobble in the frame times', () => {
    const clock = new FrameClock();
    const raw = wobbly(240);
    const smooth = raw.map((dt) => clock.tick(dt));
    const spread = (xs: number[]): number => Math.max(...xs) - Math.min(...xs);
    expect(spread(smooth.slice(60))).toBeLessThan(spread(raw.slice(60)) / 4);
  });

  it('keeps game time in step with real time', () => {
    const clock = new FrameClock();
    const raw = wobbly(600);
    const total = raw.reduce((a, b) => a + b, 0);
    const game = raw.reduce((a, dt) => a + clock.tick(dt), 0);
    expect(Math.abs(game - total)).toBeLessThan(0.005);
  });

  it('learns a faster screen', () => {
    const clock = new FrameClock();
    for (let i = 0; i < 300; i++) clock.tick(1 / 144);
    expect(clock.period).toBeCloseTo(1 / 144, 4);
  });

  it('gives a dropped frame two periods', () => {
    const clock = new FrameClock();
    for (let i = 0; i < 60; i++) clock.tick(1 / 60);
    expect(clock.tick(2 / 60 + 0.001)).toBeCloseTo(2 / 60, 3);
  });

  it('passes a long hitch through unchanged', () => {
    const clock = new FrameClock();
    for (let i = 0; i < 60; i++) clock.tick(1 / 60);
    expect(clock.tick(0.025)).toBe(0.025);
  });
});
