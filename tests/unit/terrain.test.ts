import { describe, expect, it } from 'vitest';
import { SeededRandom } from '../../src/core/random';
import { makeRidge, ridgeHeightAt } from '../../src/game/terrain';

describe('the mountain ridge', () => {
  const ridge = makeRidge(new SeededRandom(1982), 160, { peaks: 20, peakMin: 2, peakMax: 5 });

  it('loops with no seam: the height at the join is the same from both sides', () => {
    expect(ridgeHeightAt(ridge, 160 - 1e-9)).toBeCloseTo(ridgeHeightAt(ridge, 0), 6);
    expect(ridgeHeightAt(ridge, -10)).toBeCloseTo(ridgeHeightAt(ridge, 150), 6);
  });

  it('keeps its points in order along the loop', () => {
    for (let i = 1; i < ridge.points.length; i++) {
      expect(ridge.points[i]?.x).toBeGreaterThan(ridge.points[i - 1]?.x ?? Infinity);
    }
    expect(ridge.points.at(-1)?.x).toBeLessThan(160);
  });

  it('is the same every time for the same seed', () => {
    const again = makeRidge(new SeededRandom(1982), 160, { peaks: 20, peakMin: 2, peakMax: 5 });
    expect(again).toEqual(ridge);
  });
});
