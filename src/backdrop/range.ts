/**
 * Natural mountain ranges, built once as flat-shaded triangles.
 *
 * A ridgeline is made from broad massifs plus finer detail: whole harmonics of
 * the range length, so it wraps with no join. Spurs come forward under the
 * summits and gullies cut back under the saddles, which the low sun picks out.
 * A light dusting of snow sits on the highest ground only.
 */
import type { RangeShape } from '../themes/themes';
import { css, hex, mix, type Rgb } from './pen';

/** The Park-Miller random numbers the backdrop is built from, so every load draws the same world. */
export class ParkMiller {
  constructor(public seed: number) {}
  next(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return (this.seed - 1) / 2147483646;
  }
}

export interface Face {
  p: number[][];
  c: string;
}

export interface RidgePoint {
  x: number;
  y: number;
  h: number;
}

export interface Range {
  len: number;
  faces: Face[];
  ridge: RidgePoint[];
}

/** The light comes from the upper left and towards the viewer. */
const LIGHT = (() => {
  const v = [-0.55, 0.65, 0.5];
  const m = Math.hypot(...v);
  return v.map((x) => x / m) as [number, number, number];
})();

/** The height of a range's ridge at x, for things that stand on it. */
export function ridgeAt(range: { len: number; ridge: RidgePoint[] }, x: number): number {
  const R = range.ridge;
  x = ((x % range.len) + range.len) % range.len;
  for (let i = 0; i < R.length - 1; i++) {
    const a = R[i], b = R[i + 1];
    if (a && b && x >= a.x && x <= b.x) return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
  }
  return R[0]?.y ?? 0;
}

/** Structures standing on a range's ridge, built into its faces. */
const EXTRAS = {
  /** The Alien Ocean's spires, two of them with glowing rings. */
  alienSpires(rg: { len: number; ridge: RidgePoint[] }): Face[] {
    const f: Face[] = [];
    for (const u of [0.12, 0.41, 0.7, 0.88]) {
      const x = u * rg.len, y = ridgeAt(rg, x) + 4, h = 34 + u * 20;
      f.push({ p: [[x - 5, y], [x - 1, y - h], [x + 1, y - h], [x + 5, y]], c: '#1E3A44' });
      f.push({ p: [[x - 1, y - h], [x + 1, y - h], [x + 5, y], [x, y]], c: '#10242C' });
      f.push({ p: [[x - 1.5, y - h * 0.55], [x + 1.5, y - h * 0.55], [x + 1.5, y - h * 0.55 + 3], [x - 1.5, y - h * 0.55 + 3]], c: '#7AF8E8' });
      if (u > 0.6) {
        f.push({ p: [[x - 14, y - h * 0.7], [x + 14, y - h * 0.7], [x + 12, y - h * 0.7 + 3], [x - 12, y - h * 0.7 + 3]], c: '#2A4A54' });
        f.push({ p: [[x - 13, y - h * 0.7 + 3], [x + 13, y - h * 0.7 + 3], [x + 13, y - h * 0.7 + 4.5], [x - 13, y - h * 0.7 + 4.5]], c: '#5FE8D8' });
      }
    }
    return f;
  },
};

type V = [number, number, number, number, number];

/** Builds a range `len` long, its foot at `base`, up to `hMax` high, with a point every `step`. */
export function buildRange(rnd: ParkMiller, len: number, base: number, hMax: number, step: number, cols: readonly [string, string, string], snow: number, opt: RangeShape = {}): Range {
  const lit = hex(cols[0]), dark = hex(cols[1]), sn = hex(cols[2]);
  const n = Math.round(len / step), K = opt.harmonics || 26, lowK = opt.lowK || 3;
  const comps: { k: number; a: number; ph: number }[] = [];
  for (let k = 1; k <= K; k++) comps.push({ k, a: (k < lowK ? 0.35 : 1) * Math.pow(k, -(opt.rough || 1.15)), ph: rnd.next() * Math.PI * 2 });
  const raw: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = (i * len) / n;
    let v = 0;
    for (const c of comps) v += c.a * Math.sin((2 * Math.PI * c.k * x) / len + c.ph);
    raw.push(v);
  }
  const lo = Math.min(...raw), hi = Math.max(...raw);
  let H = raw.map((v) => Math.pow((v - lo) / (hi - lo), opt.sharp || 1.2));
  const plateau = opt.plateau;
  if (plateau) H = H.map((h) => Math.min(h, plateau) / plateau);
  const fl = opt.floor ?? 0.26;
  const R: RidgePoint[] = H.map((h, i) => ({ x: (i * len) / n + (rnd.next() - 0.5) * step * 0.3, y: base - hMax * (fl + (1 - fl) * h), h }));
  const r0 = R[0] ?? { x: 0, y: base, h: 0 };
  R.push({ x: len + r0.x, y: r0.y, h: r0.h });
  const at = (i: number): number => H[((i % n) + n) % n] ?? 0;
  const curv = (i: number): number => at(i) - (at(i - 2) + at(i + 2)) / 2;
  const LV = [0, 0.3, 0.64, 1];
  const grid: V[][] = R.map((r, i) => {
    const c = Math.max(-1, Math.min(1, curv(i) * 7));
    return LV.map((t, li): V => {
      const x = r.x + (li === 1 || li === 2 ? (rnd.next() - 0.5) * step * 0.5 : 0);
      const y = li === 3 ? base + 50 : r.y + (base - r.y) * t + (li === 1 || li === 2 ? (rnd.next() - 0.5) * (base - r.y) * 0.1 : 0);
      const z = li === 0 ? 0 : li === 3 ? 1.5 : t * (1 + c * 0.75) * 1.15;
      return [x, y, z * hMax * 0.55, r.h, li];
    });
  });
  // the last column is the first, moved one length on: no seam
  grid[n] = (grid[0] ?? []).map((v): V => [v[0] + len, v[1], v[2], v[3], v[4]]);
  const g = (i: number, l: number): V => grid[i]?.[l] ?? [0, 0, 0, 0, 0];
  const faces: Face[] = [];
  const shade = (a: V, b: V, c: V): Rgb => {
    const u = [b[0] - a[0], -(b[1] - a[1]), b[2] - a[2]] as const, v = [c[0] - a[0], -(c[1] - a[1]), c[2] - a[2]] as const;
    let nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const m = Math.hypot(...nn) || 1;
    nn = nn.map((x) => x / m);
    if ((nn[2] ?? 0) < 0) nn = nn.map((x) => -x);
    const [nx = 0, ny = 0, nz = 0] = nn;
    return mix(dark, lit, Math.min(1, 0.12 + Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) * 1.05));
  };
  const tri = (a: V, b: V, c: V): void => {
    faces.push({ p: [[a[0], a[1]], [b[0], b[1]], [c[0], c[1]]], c: css(shade(a, b, c)) });
  };
  for (let i = 0; i < R.length - 1; i++)
    for (let l = 0; l < 3; l++) {
      const a = g(i, l), b = g(i + 1, l), c = g(i + 1, l + 1), d = g(i, l + 1);
      if ((i + l) % 2) {
        tri(a, b, c);
        tri(a, c, d);
      } else {
        tri(a, b, d);
        tri(b, c, d);
      }
    }
  if (snow)
    for (let i = 0; i < R.length - 1; i++) {
      const A = g(i, 0), B = g(i + 1, 0);
      if (A[3] < snow || B[3] < snow) continue;
      const lerp = (p: V, q: V, t: number): V => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, 0, 0];
      const sa = 0.1 + (0.22 * (A[3] - snow)) / (1 - snow), sb = 0.1 + (0.22 * (B[3] - snow)) / (1 - snow);
      const C = lerp(B, g(i + 1, 1), sb), D = lerp(A, g(i, 1), sa);
      faces.push({ p: [[A[0], A[1]], [B[0], B[1]], [C[0], C[1]]], c: css(mix(shade(A, B, C), sn, 0.42)) });
      faces.push({ p: [[A[0], A[1]], [C[0], C[1]], [D[0], D[1]]], c: css(mix(shade(A, C, D), sn, 0.42)) });
    }
  if (opt.extras) faces.push(...EXTRAS[opt.extras]({ len, ridge: R }));
  return { len, faces, ridge: R };
}
