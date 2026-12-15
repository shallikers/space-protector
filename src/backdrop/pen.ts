/**
 * The low-poly pen: the shared helpers that paint the backdrop on a 2D canvas.
 *
 * Every helper paints on the current canvas, `bg`. The backdrop switches it
 * between its layers, and the strips point it at their own canvas while they
 * are drawn once. This is the demo's drawing code, ported as it is.
 *
 * Local units: x across, y up is negative, 0 is the foot of a district.
 * The light comes from the upper left, so fronts are lit, right sides are dark
 * and tops are pale.
 */
import { GROUND_LINE } from '../game/world';

/** A point or a polygon corner, as the demo writes them. */
export type Pt = readonly number[];
export type Rgb = readonly number[];

/** The canvas the helpers paint on. */
export let bg: CanvasRenderingContext2D = null as unknown as CanvasRenderingContext2D; // set by the backdrop before any drawing
export function setPen(ctx: CanvasRenderingContext2D): CanvasRenderingContext2D {
  const keep = bg;
  bg = ctx;
  return keep;
}

/** Comic-book ink: when set, every polygon gets a dark outline. */
export let INK: string | null = null;
export function setInk(ink: string | null): void {
  INK = ink;
}

/** The ground line in backdrop pixels, and the line the districts stand on. */
export const GB = GROUND_LINE;
export const INFRA_Y = GB - 26;

/** The seeded random numbers the strips and districts use, so every load draws the same city. Park-Miller, as in the demo. */
let sseed = 7;
export const srnd = (): number => {
  sseed = (sseed * 16807) % 2147483647;
  return (sseed - 1) / 2147483646;
};
export function setSeed(seed: number): void {
  sseed = seed;
}
export function getSeed(): number {
  return sseed;
}

export const hex = (h = '#000000'): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: Rgb, b: Rgb, t: number): number[] => a.map((v, i) => Math.round(v + ((b[i] ?? 0) - v) * t));
export const css = (c: Rgb, a?: number): string =>
  a === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;
export const dk = (c: string | undefined, k: number): string => css(mix(hex(c), [0, 0, 0], k));
export const lt = (c: string | undefined, k: number): string => css(mix(hex(c), [255, 255, 255], k));
export function hexA(c: string, a: number): string {
  const v = hex(c);
  return `rgba(${v[0]},${v[1]},${v[2]},${a})`;
}
export function dkHex(c: string, k: number): string {
  const v = mix(hex(c), [0, 0, 0], k);
  return '#' + v.map((n) => n.toString(16).padStart(2, '0')).join('');
}
export const lerpY = (x: number, x0: number, y0: number, x1: number, y1: number): number => y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
/** Picks from a list by index, wrapping round. */
export const pick = <T>(list: readonly T[], i: number): T => list[((i % list.length) + list.length) % list.length] as T;

export function poly(pts: readonly Pt[], col: string | CanvasGradient = '#000000'): void {
  bg.fillStyle = col;
  bg.beginPath();
  pts.forEach((p, i) => (i ? bg.lineTo(p[0] ?? 0, p[1] ?? 0) : bg.moveTo(p[0] ?? 0, p[1] ?? 0)));
  bg.closePath();
  bg.fill();
  if (INK) {
    bg.strokeStyle = INK;
    bg.lineWidth = 2.5;
    bg.lineJoin = 'round';
    bg.stroke();
  }
}

export function box(x: number, w: number, h: number, d: number, col: string | undefined, y0 = 0, top = true): void {
  const dx = d * 0.5, dy = -d * 0.3;
  poly([[x + w, y0], [x + w, y0 - h], [x + w + dx, y0 - h + dy], [x + w + dx, y0 + dy]], dk(col, 0.48));
  if (top) poly([[x, y0 - h], [x + dx, y0 - h + dy], [x + w + dx, y0 - h + dy], [x + w, y0 - h]], lt(col, 0.16));
  poly([[x, y0], [x, y0 - h], [x + w, y0 - h], [x + w, y0]], col);
}

export function windows(x: number, w: number, top: number, bottom: number, gx: number, gy: number, seed: number, on = 0.55, cols: readonly string[] = ['#FFD28A', '#FFE9B8']): void {
  for (let wy = top; wy < bottom - gy * 0.6; wy += gy) {
    for (let wx = x; wx < x + w - gx * 0.5; wx += gx) {
      const v = Math.abs(Math.sin(wx * 12.9898 + wy * 78.233 + seed) * 43758.5453) % 1;
      if (v < on) {
        bg.fillStyle = pick(cols, v < on * 0.3 ? 1 : 0);
        bg.fillRect(wx, wy, gx * 0.45, gy * 0.5);
      }
    }
  }
}

export function house(x: number, w: number, h: number, rh: number, d: number, wall: string | undefined, roof: string, seed = 0, lit = 0.6): void {
  const dx = d * 0.5, dy = -d * 0.3;
  poly([[x + w, 0], [x + w, -h], [x + w + dx, -h + dy], [x + w + dx, dy]], dk(wall, 0.48));
  poly([[x + w / 2, -h - rh], [x + w + 3, -h + 2], [x + w + 3 + dx, -h + 2 + dy], [x + w / 2 + dx, -h - rh + dy]], dk(roof, 0.35));
  poly([[x, 0], [x, -h], [x + w / 2, -h - rh], [x + w, -h], [x + w, 0]], wall);
  poly([[x - 3, -h + 2], [x + w / 2, -h - rh], [x + w / 2 + dx, -h - rh + dy], [x - 3 + dx, -h + 2 + dy]], roof);
  windows(x + w * 0.14, w * 0.8, -h + 10, -6, w * 0.3, 16, seed, lit);
}

export function cyl(x: number, w: number, h: number, col: string, y0 = 0, cap: 'dome' | 'cone' | 'flat' = 'dome'): void {
  const f = [0, 0.12, 0.3, 0.5];
  for (let i = 0; i < 4; i++)
    poly([[x + (i * w) / 4, y0], [x + (i * w) / 4, y0 - h], [x + ((i + 1) * w) / 4, y0 - h], [x + ((i + 1) * w) / 4, y0]], i === 0 ? lt(col, 0.1) : dk(col, f[i] ?? 0));
  if (cap === 'dome')
    for (let i = 0; i < 4; i++) {
      const a0 = Math.PI - (i * Math.PI) / 4, a1 = Math.PI - ((i + 1) * Math.PI) / 4, r = w / 2, cx = x + r;
      poly(
        [
          [cx + Math.cos(a0) * r, y0 - h],
          [cx + Math.cos(a0) * r * 0.55, y0 - h - Math.sin(a0) * r * 0.6 - (i === 0 ? r * 0.15 : r * 0.35)],
          [cx + Math.cos(a1) * r * 0.55, y0 - h - Math.sin(a1) * r * 0.6 - (i === 3 ? r * 0.15 : r * 0.35)],
          [cx + Math.cos(a1) * r, y0 - h],
        ],
        i < 2 ? lt(col, 0.2 - i * 0.1) : dk(col, 0.15 + (i - 2) * 0.2),
      );
    }
  if (cap === 'cone') {
    poly([[x, y0 - h], [x + w / 2, y0 - h - w * 0.6], [x + w / 2, y0 - h]], lt(col, 0.15));
    poly([[x + w / 2, y0 - h - w * 0.6], [x + w, y0 - h], [x + w / 2, y0 - h]], dk(col, 0.4));
  }
}

export function tree(x: number, h: number, col: string, kind: 'round' | 'pine' = 'round'): void {
  poly([[x - 2, 0], [x - 2, -h * 0.35], [x + 2, -h * 0.35], [x + 2, 0]], '#3A2A1E');
  if (kind === 'pine') {
    for (let k = 0; k < 3; k++) {
      const yb = -h * (0.25 + k * 0.22), ww = h * (0.3 - k * 0.07);
      poly([[x - ww, yb], [x, yb - h * 0.38], [x, yb]], lt(col, 0.12));
      poly([[x, yb - h * 0.38], [x + ww, yb], [x, yb]], dk(col, 0.35));
    }
  } else {
    const r = h * 0.32, cy = -h * 0.62;
    poly([[x - r, cy], [x - r * 0.5, cy - r * 0.9], [x, cy - r], [x, cy + r * 0.9], [x - r * 0.5, cy + r * 0.8]], lt(col, 0.1));
    poly([[x, cy - r], [x + r * 0.5, cy - r * 0.9], [x + r, cy], [x + r * 0.5, cy + r * 0.8], [x, cy + r * 0.9]], dk(col, 0.32));
  }
}

export function plume(x: number, y: number, t: number, col: string, n = 7, spread = 1, rise = 1, alpha = 0.42): void {
  for (let i = 0; i < n; i++) {
    const u = (((t * 0.12 * rise + i / n) % 1) + 1) % 1, r = 12 + u * 50 * spread;
    const px = x + Math.sin(i * 2.3 + t * 0.3) * 8 + u * 70 * spread, py = y - u * 200 * rise;
    bg.globalAlpha = Math.min(1, u * 6) * (1 - u) * alpha;
    const s = r;
    poly([[px - s, py], [px - s * 0.5, py - s * 0.85], [px + s * 0.5, py - s * 0.85], [px + s, py], [px + s * 0.5, py + s * 0.85], [px - s * 0.5, py + s * 0.85]], col);
    bg.globalAlpha *= 0.6;
    poly([[px - s * 0.5, py - s * 0.85], [px + s * 0.5, py - s * 0.85], [px + s, py], [px, py]], lt(col, 0.25));
  }
  bg.globalAlpha = 1;
}

export function flame(x: number, y: number, s: number, t: number, k = 0): void {
  const f = 1 + Math.sin(t * 13 + k) * 0.18 + Math.sin(t * 7.3 + k * 2) * 0.12;
  poly([[x - s * 0.5, y], [x - s * 0.2, y - s * 1.1 * f], [x, y - s * 1.7 * f], [x + s * 0.25, y - s * 1.05 * f], [x + s * 0.5, y]], 'rgba(255,110,30,.85)');
  poly([[x - s * 0.28, y], [x, y - s * 1.05 * f], [x + s * 0.28, y]], 'rgba(255,214,120,.95)');
}

/** A soft round glow. The colour has an A where its alpha goes, such as 'rgba(255,194,31,A)'. */
export function glowDisc(x: number, y: number, r: number, col: string, a = 0.5): void {
  const g = bg.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col.replace('A', String(a)));
  g.addColorStop(1, col.replace('A', '0'));
  bg.fillStyle = g;
  bg.fillRect(x - r, y - r, r * 2, r * 2);
}

export function fields(x0: number, x1: number, cols: readonly string[]): void {
  for (let i = 0; i < 4; i++) {
    const y = 4 + i * 11;
    poly([[x0 - i * 26, y], [x1 + i * 26, y], [x1 + (i + 1) * 26, y + 11], [x0 - (i + 1) * 26, y + 11]], pick(cols, i));
  }
}

export function sails(x: number, y: number, r: number, a: number, col: string): void {
  for (let k = 0; k < 4; k++) {
    const b = a + (k * Math.PI) / 2, c = Math.cos(b), s = Math.sin(b), px = -s, py = c;
    poly(
      [
        [x + c * 6 + px * 2, y + s * 6 + py * 2],
        [x + c * r + px * 2, y + s * r + py * 2],
        [x + c * r + px * 11, y + s * r + py * 11],
        [x + c * 14 + px * 11, y + s * 14 + py * 11],
      ],
      k % 2 ? col : dk(col, 0.25),
    );
  }
}

export function blades(x: number, y: number, r: number, a: number, col: string): void {
  for (let k = 0; k < 3; k++) {
    const b = a + (k * Math.PI * 2) / 3, c = Math.cos(b), s = Math.sin(b);
    poly([[x - s * 3, y + c * 3], [x + c * r, y + s * r], [x + s * 3, y - c * 3]], col);
  }
}

/** Draws something, then its faint reflection below it. */
export function reflect(fn: () => void, a = 0.22): void {
  fn();
  bg.save();
  bg.globalAlpha = a;
  bg.scale(1, -0.45);
  fn();
  bg.restore();
}

/** A weathered rock: a rounded outline split into facets around an off-centre point, each lit by its angle to the sun. */
export function rock(cx: number, base: number, w: number, h: number, sd: number, lit: string, dark: string, n = 12): void {
  let s = sd * 9301 + 49297;
  const r = (): number => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const pts: number[][] = [[cx - w / 2, base]];
  for (let i = 1; i < n; i++) {
    const a = Math.PI - (i * Math.PI) / n, j = 0.82 + r() * 0.3;
    pts.push([cx + ((Math.cos(a) * w) / 2) * j, base - Math.sin(a) * h * (j * 0.9 + 0.1) * (1 - Math.abs(Math.cos(a)) * 0.15)]);
  }
  pts.push([cx + w / 2, base]);
  const c = [cx - w * 0.1, base - h * 0.5] as const, L = hex(lit), D = hex(dark);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i] ?? c, b = pts[i + 1] ?? c;
    const mx = ((a[0] ?? 0) + (b[0] ?? 0)) / 2 - c[0], my = ((a[1] ?? 0) + (b[1] ?? 0)) / 2 - c[1], m = Math.hypot(mx, my) || 1;
    const k = Math.max(0, (-mx / m) * 0.62 + (-my / m) * 0.78);
    poly([c, a, b], css(mix(D, L, 0.15 + k * 0.85)));
  }
  poly([[c[0] - w * 0.08, c[1]], c, [c[0] + w * 0.06, c[1] + h * 0.2]], css(mix(D, L, 0.5)));
}

/** A sea arch: one continuous band of rock from foot to foot, the feet widening into the water. */
export function archBand(cx: number, base: number, span: number, h: number, th: number, sd: number, lit: string, dark: string, foam: boolean): void {
  const L = hex(lit), D = hex(dark), N = 16, P: number[][] = [], Q: number[][] = [];
  for (let i = 0; i <= N; i++) {
    const a = Math.PI + (i * Math.PI) / N, s = Math.abs(Math.sin(a)), j = 1 + ((i * 37 + sd) % 9) / 70, foot = 1 - s;
    P.push([cx + Math.cos(a) * (span / 2 + th * (1 + foot * 0.8)) * j, base + 12 * foot + Math.sin(a) * h * j]);
    Q.push([cx + Math.cos(a) * (span / 2 - th * 0.15 * s), base + 12 * foot + Math.sin(a) * (h - th)]);
  }
  const at = (list: number[][], i: number): number[] => list[i] ?? [0, 0];
  for (let i = 0; i < N; i++) {
    const am = Math.PI + ((i + 0.5) * Math.PI) / N, k = Math.max(0, -Math.cos(am) * 0.62 - Math.sin(am) * 0.78);
    const p0 = at(P, i), q0 = at(Q, i);
    poly([q0, p0, at(P, i + 1), at(Q, i + 1)], css(mix(D, L, 0.14 + k * 0.86)));
    const mid = [((p0[0] ?? 0) + (q0[0] ?? 0)) / 2, ((p0[1] ?? 0) + (q0[1] ?? 0)) / 2];
    poly([q0, mid, at(Q, i + 1)], css(mix(D, L, 0.08 + k * 0.5)));
  }
  if (foam)
    for (const fx of [(at(P, 0)[0] ?? 0) + th * 0.6, (at(P, N)[0] ?? 0) - th * 0.6]) {
      bg.fillStyle = 'rgba(210,255,245,.55)';
      bg.beginPath();
      bg.ellipse(fx, base + 4, th * 1.4, 4, 0, 0, Math.PI * 2);
      bg.fill();
    }
}

/** A building of glass: sunset reflected on its face, white mullions and a pale roof. */
export function glassBox(x: number, w: number, h: number, d: number, y0 = 0, red = false): void {
  const dx = d * 0.5, dy = -d * 0.3;
  poly([[x + w, y0], [x + w, y0 - h], [x + w + dx, y0 - h + dy], [x + w + dx, y0 + dy]], '#3A4688');
  poly([[x, y0 - h], [x + dx, y0 - h + dy], [x + w + dx, y0 - h + dy], [x + w, y0 - h]], '#E8E0F2');
  const g = bg.createLinearGradient(x, y0 - h, x + w, y0);
  g.addColorStop(0, '#FFC4A4');
  g.addColorStop(0.55, '#B8A4DC');
  g.addColorStop(1, '#6A6AB8');
  bg.fillStyle = g;
  bg.fillRect(x, y0 - h, w, h);
  bg.fillStyle = 'rgba(255,255,255,.75)';
  for (let y = y0 - h + 10; y < y0; y += 12) bg.fillRect(x, y, w, 1.6);
  for (let xx = x + 14; xx < x + w; xx += 18) bg.fillRect(xx, y0 - h, 1.2, h);
  bg.fillStyle = 'rgba(255,255,255,.28)';
  bg.beginPath();
  bg.moveTo(x, y0 - h * 0.55);
  bg.lineTo(x + w * 0.7, y0 - h);
  bg.lineTo(x + w, y0 - h);
  bg.lineTo(x + w, y0 - h * 0.9);
  bg.lineTo(x, y0 - h * 0.3);
  bg.fill();
  bg.fillStyle = '#F4F0F8';
  bg.fillRect(x - 2, y0 - h - 4, w + 4, 5);
  if (red) {
    bg.fillStyle = '#E8302A';
    bg.fillRect(x, y0 - h - 4, w, 4);
  }
}
