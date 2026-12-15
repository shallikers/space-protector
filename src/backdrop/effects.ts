/**
 * The backdrop's moving effects: the low-poly sea, sky features, holograms,
 * smoke, lines of data and rain. Each reads the current theme's look.
 */
import { tuning } from '../tuning';
import type { ThemeLook } from '../themes/themes';
import { VH, VW, WORLD } from '../game/world';
import { GB, bg, css, hex, mix, plume, poly, setPen, setSeed, srnd } from './pen';
import { drawStrip, type Strip } from './strips';

const PB = tuning.parallax.back;
const PM = tuning.parallax.middle;

/** A low-poly sea: rows of facets from the horizon to the shore, each row scrolling faster as it comes nearer. */
export function drawSea(look: ThemeLook, cam: number, t: number): void {
  const S = look.sea;
  if (!S) return;
  const top = S.horizon, bot = GB + 4, rows = 8, deep = hex(S.deep), light = hex(S.light), far = hex(S.far || S.light);
  const fy = (r: number): number => top + (bot - top) * Math.pow(r / rows, 1.55);
  bg.fillStyle = S.far || S.light;
  bg.fillRect(-20, top - 1, VW + 40, bot - top + 2);
  for (let r = 0; r < rows; r++) {
    const y0 = fy(r), y1 = fy(r + 1), p = 0.3 + (0.55 * r) / (rows - 1), L2 = WORLD * p, step = L2 / Math.round(L2 / (26 + r * 13)), off = cam * p;
    const amp = (1.2 + r * 1.3) * (S.calm || 1), k1 = (2 * Math.PI * Math.round(L2 / 150)) / L2, k2 = (2 * Math.PI * Math.round(L2 / 62)) / L2;
    const sp = S.calm ? 0.55 : 1;
    const wv = (x: number, ph: number): number => Math.sin(x * k1 + t * 1.1 * sp + r * 1.7 + ph) * amp + Math.sin(x * k2 - t * 1.7 * sp + r) * amp * 0.5;
    const base = mix(far, deep, Math.min(1, (r / (rows - 1)) * 1.1));
    const x0 = Math.floor((off - 20) / step) * step;
    for (let wx = x0; wx < off + VW + step; wx += step) {
      const sx = wx - off;
      const a = [sx, y0 + wv(wx, 0)] as const, b = [sx + step, y0 + wv(wx + step, 0)] as const;
      const c = [sx + step + step * 0.5, y1 + wv(wx + step * 1.5, 2)] as const, d = [sx + step * 0.5, y1 + wv(wx + step * 0.5, 2)] as const;
      const s1 = (b[1] - a[1]) / step, s2 = (c[1] - d[1]) / step;
      poly([a, b, d], css(mix(base, light, Math.max(0, Math.min(1, 0.35 - s1 * 3.2)))));
      poly([b, c, d], css(mix(base, light, Math.max(0, Math.min(1, 0.2 - s2 * 3.2)))));
      if (S.edge && Math.sin(wx * 0.37 + r * 2.1 + t * 0.8) > 0.55) {
        bg.strokeStyle = `rgba(110,255,235,${0.18 + r * 0.05})`;
        bg.lineWidth = 1.2;
        bg.beginPath();
        bg.moveTo(a[0], a[1]);
        bg.lineTo(b[0], b[1]);
        bg.stroke();
      }
      const g = (Math.sin(wx * 12.9898 + r * 78.233) * 43758.5453) % 1;
      if (g > 0.86 && Math.sin(t * 3 + wx) > 0.55) {
        bg.fillStyle = S.glint;
        bg.fillRect(sx + step * 0.3, y0 + (y1 - y0) * 0.3, 2 + r * 0.6, 1.5);
      }
    }
  }
}

let reflectCanvas: HTMLCanvasElement | null = null;

/** The harbour skyline's reflection, wobbling in the water. */
function harbourReflect(look: ThemeLook, back: Strip | null, cam: number, t: number): void {
  const S = look.sea;
  if (!S || !back) return;
  const top = S.horizon, H = GB + 4 - top;
  if (!reflectCanvas) {
    reflectCanvas = document.createElement('canvas');
    reflectCanvas.width = VW;
    reflectCanvas.height = 140;
  }
  const rc = reflectCanvas.getContext('2d');
  if (!rc) return;
  rc.clearRect(0, 0, VW, 140);
  const keep = setPen(rc);
  bg.save();
  bg.scale(1, -0.8);
  drawStrip(back, cam, PB, 0);
  bg.restore();
  setPen(keep);
  bg.save();
  bg.globalCompositeOperation = 'lighter';
  for (let y = 0; y < H; y += 2) {
    const dx = Math.sin(y * 0.45 + t * 2.4) * (1 + y * 0.12) + Math.sin(y * 1.3 - t * 3.1) * (1 + y * 0.06);
    const a = 0.5 * Math.pow(1 - y / H, 1.4) * (0.75 + 0.25 * Math.sin(y * 2.1 + t * 5));
    bg.globalAlpha = Math.max(0, a);
    bg.drawImage(reflectCanvas, 0, Math.min(139, y * 1.1), VW, 2, dx, top + y, VW, 2);
  }
  bg.restore();
}

/** Sea extras: the city's reflection and the reef glowing below. */
export function seaExtras(look: ThemeLook, back: Strip | null, cam: number, t: number): void {
  const S = look.sea;
  if (!S) return;
  const bot = GB + 4;
  if (S.wobble) harbourReflect(look, back, cam, t);
  if (S.reef) {
    bg.save();
    bg.globalCompositeOperation = 'lighter';
    const p = 0.85, off = cam * p, L2 = WORLD * p;
    for (let i = 0; i < 40; i++) {
      const wx = (i * L2) / 40 + Math.sin(i * 7) * 40, sx = (((wx - off) % L2) + L2) % L2;
      if (sx > VW + 60) continue;
      const y = bot - 8 - (i % 3) * 6, c = i % 3 === 0 ? '180,92,255' : i % 3 === 1 ? '58,232,216' : '255,120,200', a = 0.2 + Math.sin(t * 1.3 + i) * 0.08;
      const g = bg.createRadialGradient(sx, y, 0, sx, y, 26 + (i % 4) * 8);
      g.addColorStop(0, `rgba(${c},${a})`);
      g.addColorStop(1, `rgba(${c},0)`);
      bg.fillStyle = g;
      bg.fillRect(sx - 60, y - 40, 120, 60);
    }
    bg.restore();
  }
}

/** Sky features: a low sun, a moon, the alien shell in the valley sky, and a cloud deck. */
export function skyFeatures(look: ThemeLook, cam: number): void {
  if (look.sun) {
    const [sx, sy] = look.sun;
    const g = bg.createRadialGradient(sx, sy, 0, sx, sy, 380);
    g.addColorStop(0, 'rgba(255,236,200,.95)');
    g.addColorStop(0.08, 'rgba(255,200,150,.7)');
    g.addColorStop(0.4, 'rgba(255,150,130,.22)');
    g.addColorStop(1, 'rgba(255,150,130,0)');
    bg.fillStyle = g;
    bg.fillRect(0, 0, VW, VH);
  }
  if (look.moon) {
    const [mx, my, r] = look.moon;
    const g = bg.createRadialGradient(mx, my, r * 0.8, mx, my, r * 3.2);
    g.addColorStop(0, 'rgba(190,210,255,.16)');
    g.addColorStop(1, 'rgba(190,210,255,0)');
    bg.fillStyle = g;
    bg.fillRect(mx - r * 4, my - r * 4, r * 8, r * 8);
    bg.fillStyle = '#C8D0E4';
    bg.beginPath();
    bg.arc(mx, my, r, 0, Math.PI * 2);
    bg.fill();
    bg.fillStyle = 'rgba(170,180,210,.35)';
    for (const [dx, dy, rr] of [[-14, -8, 9], [12, 10, 6], [4, -18, 5], [-6, 16, 4]] as const) {
      bg.beginPath();
      bg.arc(mx + dx, my + dy, rr, 0, Math.PI * 2);
      bg.fill();
    }
  }
  if (look.shell) {
    const tile = VW, x = ((((tile * 0.64 - cam * 0.2) % tile) + tile) % tile), y = GB - 190, s = 1;
    for (const k of [0, -tile]) {
      const cx = x + k + (x + k < -60 ? tile : 0);
      if (cx < -60 || cx > VW + 60) continue;
      const g = bg.createRadialGradient(cx, y + 80, 0, cx, y + 80, 90);
      g.addColorStop(0, 'rgba(200,210,230,.18)');
      g.addColorStop(1, 'rgba(200,210,230,0)');
      bg.fillStyle = g;
      bg.fillRect(cx - 90, y, 180, 160);
      bg.globalAlpha = 0.9;
      poly([[cx, y - 62 * s], [cx - 13, y - 36], [cx - 19, y], [cx - 15, y + 34], [cx, y + 58], [cx, y - 62]], '#3A4050');
      poly([[cx, y - 62], [cx + 12, y - 38], [cx + 17, y], [cx + 13, y + 34], [cx, y + 58]], '#1E2230');
      bg.strokeStyle = 'rgba(160,175,200,.35)';
      bg.lineWidth = 1;
      bg.beginPath();
      bg.moveTo(cx, y - 62);
      bg.lineTo(cx - 13, y - 36);
      bg.lineTo(cx - 19, y);
      bg.stroke();
      bg.globalAlpha = 1;
    }
  }
  if (look.clouds) {
    setSeed(91);
    bg.fillStyle = look.clouds;
    bg.beginPath();
    bg.moveTo(-20, -20);
    let x = -20;
    while (x < VW + 40) {
      bg.lineTo(x, 26 + srnd() * 40);
      x += 40 + srnd() * 60;
    }
    bg.lineTo(VW + 40, -20);
    bg.closePath();
    bg.fill();
  }
}

/** Night City holograms over the harbour: rings, a column, a can and a dancer. */
export function holograms(cam: number, t: number): void {
  const L2 = WORLD * PB;
  const items = [[0.08, 'ring'], [0.27, 'column'], [0.46, 'can'], [0.63, 'dancer'], [0.82, 'ring2']] as const;
  bg.save();
  bg.globalCompositeOperation = 'lighter';
  for (const [u, kind] of items) {
    const sx = (((u * L2 - cam * PB) % L2) + L2) % L2;
    if (sx > VW + 120) continue;
    const y = GB - 200, fl = 0.3 + Math.sin(t * 9 + u * 40) * 0.05 + (Math.sin(t * 1.7 + u * 9) > 0.96 ? -0.2 : 0);
    bg.globalAlpha = Math.max(0, fl);
    if (kind === 'ring' || kind === 'ring2') {
      const k = Math.cos(t * 1.1 + u * 7), c = kind === 'ring' ? '#FFC21F' : '#5FE8FF';
      bg.strokeStyle = c;
      bg.lineWidth = 6;
      bg.beginPath();
      bg.ellipse(sx, y, Math.abs(k) * 46 + 2, 46, 0, 0, Math.PI * 2);
      bg.stroke();
      bg.fillStyle = c;
      bg.fillRect(sx - Math.abs(k) * 20, y - 6, Math.abs(k) * 40, 12);
    }
    if (kind === 'column') {
      bg.fillStyle = '#FF4FA8';
      bg.fillRect(sx - 18, y - 90, 36, 160);
      bg.globalAlpha = fl * 1.6;
      bg.fillStyle = '#FFFFFF';
      for (let i = 0; i < 6; i++) bg.fillRect(sx - 12, y - 84 + ((t * 30 + i * 26) % 150), 24 * (((i * 0.37) % 1) + 0.3), 5);
    }
    if (kind === 'can') {
      const k = Math.abs(Math.cos(t * 0.9));
      bg.fillStyle = '#5FE8FF';
      bg.fillRect(sx - 22 * k - 4, y - 50, 44 * k + 8, 96);
      bg.fillStyle = '#FF86E0';
      bg.fillRect(sx - 22 * k - 4, y - 14, 44 * k + 8, 18);
      bg.beginPath();
      bg.ellipse(sx, y - 50, 22 * k + 4, 7, 0, 0, Math.PI * 2);
      bg.fill();
    }
    if (kind === 'dancer') {
      const sw = Math.sin(t * 2.2) * 0.25, pink = '#FF86E0';
      bg.save();
      bg.translate(sx, y + 60);
      bg.rotate(sw * 0.3);
      poly([[-8, -150], [8, -150], [10, -128], [-10, -128]], pink);
      poly([[-14, -126], [14, -126], [10, -70], [-10, -70]], pink);
      poly([[-12, -122], [-44, -150 + sw * 40], [-40, -154 + sw * 40], [-8, -118]], pink);
      poly([[12, -122], [40, -100 - sw * 40], [44, -104 - sw * 40], [8, -118]], pink);
      poly([[-10, -70], [-22, 0], [-14, 0], [-2, -70]], pink);
      poly([[2, -70], [18 + sw * 20, 0], [26 + sw * 20, 0], [10, -70]], pink);
      bg.restore();
    }
    bg.globalAlpha = fl * 0.5;
    bg.fillStyle = 'rgba(0,0,0,.6)';
    bg.globalCompositeOperation = 'source-over';
    for (let yy = y - 160; yy < y + 70; yy += 4) bg.fillRect(sx - 60, yy, 120, 1);
    bg.globalCompositeOperation = 'lighter';
  }
  bg.restore();
}

/** Mega-City's smoke, rising from behind the sprawl. */
export function smokeLayer(cam: number, t: number): void {
  for (let i = 0; i < 6; i++) {
    const L2 = WORLD * PM, wx = (i * L2) / 6 + 140, sx = (((wx - cam * PM) % L2) + L2) % L2;
    if (sx > VW + 200) continue;
    plume(sx, GB - 60, t * 0.7 + i * 3, i % 2 ? '#3A3C46' : '#44404A', 10, 2.8, 1.6, 0.18);
  }
}

/** Neo-Tokyo's odd line of data, climbing the skyline. */
export function dataLines(cam: number, t: number): void {
  const L2 = WORLD * PB;
  for (let i = 0; i < 5; i++) {
    const ph = (t * 0.25 + i * 0.37) % 1;
    if (ph > 0.3) continue;
    const sx = (((((i * L2) / 5 + 90 - cam * PB) % L2) + L2) % L2);
    if (sx > VW) continue;
    const y = GB - 50 - (ph / 0.3) * 110;
    bg.fillStyle = i % 2 ? 'rgba(95,232,255,.8)' : 'rgba(140,255,160,.8)';
    bg.fillRect(sx, y, 1.5, 14);
    bg.fillStyle = 'rgba(95,232,255,.25)';
    bg.fillRect(sx, y + 14, 1.5, 30);
  }
}

/** Rain, slanting across the whole view. */
export function rain(t: number, col: string): void {
  bg.strokeStyle = col;
  bg.lineWidth = 1;
  bg.beginPath();
  for (let i = 0; i < 160; i++) {
    const x = ((i * 97.3 + t * 260) % (VW + 200)) - 100, y = ((i * 53.7 + t * 900) % (VH + 60)) - 40;
    bg.moveTo(x, y);
    bg.lineTo(x - 7, y + 22);
  }
  bg.stroke();
}
