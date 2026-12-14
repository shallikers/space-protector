/**
 * The shape of a row of mountains: its rules, with no drawing.
 *
 * A ridge is a line of peaks and valleys that loops: its last point joins
 * back on to its first, so the row repeats with no visible seam.
 * The mountain view builds its 3D mesh from this, and the radar draws its outline.
 */
import type { SeededRandom } from '../core/random';
import { wrap } from '../core/wrap';

export interface RidgePoint {
  /** Position along the loop, from 0 to the loop's width. */
  x: number;
  /** Height above the ground line. */
  height: number;
}

export interface Ridge {
  width: number;
  /** The points in order. The loop closes from the last point back to the first. */
  points: readonly RidgePoint[];
}

export interface RidgeShape {
  peaks: number;
  peakMin: number;
  peakMax: number;
}

/** Makes a looping ridge with the given number of peaks, each with a valley after it. */
export function makeRidge(random: SeededRandom, width: number, shape: RidgeShape): Ridge {
  const step = width / (shape.peaks * 2);
  const points: RidgePoint[] = [];
  for (let i = 0; i < shape.peaks; i++) {
    const peak = random.range(shape.peakMin, shape.peakMax);
    points.push({ x: (2 * i + random.range(-0.3, 0.3)) * step, height: peak });
    points.push({ x: (2 * i + 1 + random.range(-0.3, 0.3)) * step, height: peak * random.range(0.25, 0.55) });
  }
  // Keep every point inside the loop and in order, even after the jitter.
  const first = points[0];
  if (first) first.x = 0;
  return { width, points };
}

/** The ridge height at any position, wrapping round the loop. */
export function ridgeHeightAt(ridge: Ridge, x: number): number {
  const p = wrap(x, ridge.width);
  const pts = ridge.points;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    if (!a || !b) break;
    const bx = i + 1 === pts.length ? ridge.width : b.x;
    if (p >= a.x && p <= bx) {
      const t = bx === a.x ? 0 : (p - a.x) / (bx - a.x);
      return a.height + (b.height - a.height) * t;
    }
  }
  return pts[0]?.height ?? 0;
}
