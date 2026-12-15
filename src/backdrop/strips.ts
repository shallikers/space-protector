/**
 * Pre-drawn strips: skylines and megastructures that stand in for a mountain range.
 *
 * Each is drawn once into a canvas exactly one layer's length long, so it
 * scrolls with no join. Items near an edge are drawn again one length on.
 * Each strip resets the seeded random numbers first, so every load draws the
 * same city.
 */
import type { StripName, ThemeLook } from '../themes/themes';
import { VW } from '../game/world';
import { bg, css, hex, hexA, mix, pick, setPen, setSeed, srnd, type Rgb } from './pen';

export interface Strip {
  cv: HTMLCanvasElement;
  len: number;
  base: number;
}

const STRIP_H = 420;
const STRIP_BASE = 360;

/** Draws a strip once, at its three copies, into its own canvas. */
export function makeStrip(len: number, draw: (len: number) => void): Strip {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(len);
  cv.height = STRIP_H;
  const ctx = cv.getContext('2d');
  if (!ctx) return { cv, len, base: STRIP_BASE };
  const keep = setPen(ctx);
  for (const k of [-1, 0, 1]) {
    bg.save();
    bg.translate(k * len, STRIP_BASE);
    draw(len);
    bg.restore();
  }
  setPen(keep);
  return { cv, len, base: STRIP_BASE };
}

/** Draws a strip on the current canvas, scrolled for the camera at parallax p, its foot at `base`. */
export function drawStrip(S: Strip, cam: number, p: number, base: number): void {
  const off = (((cam * p) % S.len) + S.len) % S.len;
  for (const k of [-1, 0, 1]) {
    const dx = Math.round(-off + k * S.len);
    if (dx > VW || dx + S.len < 0) continue;
    bg.drawImage(S.cv, dx, base - S.base);
  }
}

const PRIMARY = ['#E8302A', '#FFC21F', '#2A6AE8'];
const choose = <T>(list: readonly T[]): T => pick(list, Math.floor(srnd() * list.length));

// ---- Rain City ----
function bladeBack(len: number): void {
  setSeed(23);
  for (let x = 0; x < len; ) {
    const w = 16 + srnd() * 44, h = 50 + Math.pow(srnd(), 1.3) * 66;
    bg.fillStyle = '#1A2230';
    bg.fillRect(x, -h, w, h + 60);
    bg.fillStyle = '#141A26';
    bg.fillRect(x + w * 0.62, -h, w * 0.38, h + 60);
    for (let wy = -h + 5; wy < 0; wy += 6)
      for (let wx = x + 2; wx < x + w - 4; wx += 4)
        if (srnd() < 0.1) {
          bg.fillStyle = srnd() < 0.75 ? 'rgba(255,170,90,.45)' : 'rgba(120,220,230,.45)';
          bg.fillRect(wx, wy, 1.5, 1.5);
        }
    if (srnd() < 0.09) {
      const sx = x + w + 4, sh = 60 + srnd() * 50;
      bg.fillStyle = '#1E2632';
      bg.fillRect(sx, -sh, 5, sh + 60);
      const g = bg.createRadialGradient(sx + 2, -sh - 8, 0, sx + 2, -sh - 8, 30);
      g.addColorStop(0, 'rgba(255,170,80,.8)');
      g.addColorStop(1, 'rgba(255,110,40,0)');
      bg.fillStyle = g;
      bg.fillRect(sx - 30, -sh - 40, 64, 64);
      bg.fillStyle = 'rgba(255,210,140,.9)';
      bg.beginPath();
      bg.moveTo(sx - 2, -sh);
      bg.lineTo(sx + 2.5, -sh - 14);
      bg.lineTo(sx + 7, -sh);
      bg.fill();
      x += 10;
    }
    x += w + srnd() * 6;
  }
}

function bladeMid(len: number): void {
  setSeed(29);
  for (let x = 0; x < len; ) {
    const w = 18 + srnd() * 50, h = 26 + Math.pow(srnd(), 1.5) * 76, angled = srnd() < 0.35;
    if (angled) {
      const m = x + w * (0.35 + srnd() * 0.3);
      bg.fillStyle = '#18202C';
      bg.fillRect(x, -h, m - x, h + 60);
      bg.fillStyle = '#0A0E16';
      bg.fillRect(m, -h + 3, x + w - m, h + 60);
      bg.fillStyle = 'rgba(120,150,180,.35)';
      bg.fillRect(m, -h, 1, h);
      bg.beginPath();
      bg.moveTo(x, -h);
      bg.lineTo(m, -h - 5);
      bg.lineTo(x + w, -h + 3);
      bg.lineTo(m, -h);
      bg.fillStyle = '#222C3A';
      bg.fill();
    } else {
      bg.fillStyle = '#0E1320';
      bg.fillRect(x, -h, w, h + 60);
      bg.fillStyle = '#080B12';
      bg.fillRect(x + w - 4, -h, 4, h + 60);
    }
    for (let wy = -h + 6; wy < 0; wy += 7)
      for (let wx = x + 3; wx < x + w - 6; wx += 5)
        if (srnd() < 0.2) {
          bg.fillStyle = srnd() < 0.7 ? 'rgba(255,176,96,.85)' : 'rgba(95,232,216,.8)';
          bg.fillRect(wx, wy, 2, 2);
        }
    if (srnd() < 0.08) {
      const sx = x + w + 3, sh = h + 20 + srnd() * 40;
      bg.fillStyle = '#141A24';
      bg.fillRect(sx, -sh, 7, sh + 60);
      bg.fillStyle = '#2A3240';
      bg.fillRect(sx - 2, -sh, 11, 4);
      const g = bg.createRadialGradient(sx + 3, -sh - 12, 0, sx + 3, -sh - 12, 40);
      g.addColorStop(0, 'rgba(255,170,80,.85)');
      g.addColorStop(1, 'rgba(255,110,40,0)');
      bg.fillStyle = g;
      bg.fillRect(sx - 40, -sh - 56, 86, 86);
      bg.fillStyle = 'rgba(255,220,150,.95)';
      bg.beginPath();
      bg.moveTo(sx, -sh);
      bg.lineTo(sx + 3.5, -sh - 20);
      bg.lineTo(sx + 9, -sh);
      bg.fill();
      x += 12;
    }
    x += w + srnd() * 4;
  }
}

// ---- City of Glass ----
function glassTowerFace(x: number, w: number, h: number, sun: readonly [string, string], shade: string, hz: Rgb, amt = 0): void {
  const g = bg.createLinearGradient(x, -h, x, 0);
  g.addColorStop(0, css(mix(hex(sun[0]), hz, amt)));
  g.addColorStop(1, css(mix(hex(sun[1]), hz, amt)));
  bg.fillStyle = g;
  bg.fillRect(x, -h, w * 0.64, h + 60);
  bg.fillStyle = css(mix(hex(shade), hz, amt * 0.8));
  bg.fillRect(x + w * 0.64, -h, w * 0.36, h + 60);
  bg.fillStyle = 'rgba(255,255,255,.22)';
  for (let y = -h + 4; y < 0; y += 5) bg.fillRect(x, y, w * 0.64, 0.8);
  bg.fillStyle = 'rgba(255,255,255,.3)';
  bg.beginPath();
  bg.moveTo(x, -h * 0.7);
  bg.lineTo(x + w * 0.64, -h * 0.95);
  bg.lineTo(x + w * 0.64, -h * 0.85);
  bg.lineTo(x, -h * 0.6);
  bg.fill();
}

function glassBack(len: number): void {
  setSeed(35);
  const hz = hex('#B8A8D8');
  for (let x = 0; x < len; ) {
    const w = 18 + srnd() * 34, h = 50 + Math.pow(srnd(), 1.2) * 62, top = srnd();
    glassTowerFace(x, w, h, ['#F6C4A8', '#A898CC'], '#6A6AA8', hz, 0.35);
    if (top < 0.3) {
      bg.fillStyle = '#E8C8C0';
      bg.beginPath();
      bg.moveTo(x, -h);
      bg.lineTo(x + w * 0.5, -h - w * 1.2);
      bg.lineTo(x + w * 0.64, -h);
      bg.fill();
      bg.fillStyle = '#7A78B0';
      bg.beginPath();
      bg.moveTo(x + w * 0.5, -h - w * 1.2);
      bg.lineTo(x + w, -h);
      bg.lineTo(x + w * 0.64, -h);
      bg.fill();
    } else if (top < 0.5) {
      bg.fillStyle = '#A8A0C8';
      bg.fillRect(x + w * 0.45, -h - 16, 1.5, 16);
    }
    x += w + 2 + srnd() * 12;
  }
}

function glassMid(len: number): void {
  setSeed(47);
  for (let x = 0; x < len; ) {
    const w = 22 + srnd() * 48, h = 26 + Math.pow(srnd(), 1.4) * 74, kind = srnd();
    if (kind < 0.4) {
      bg.fillStyle = '#F2EEF6';
      bg.fillRect(x, -h, w * 0.7, h + 60);
      bg.fillStyle = '#9A98C4';
      bg.fillRect(x + w * 0.7, -h, w * 0.3, h + 60);
      bg.fillStyle = 'rgba(90,100,170,.35)';
      for (let y = -h + 5; y < 0; y += 6) bg.fillRect(x + 2, y, w * 0.7 - 4, 2);
    } else if (kind < 0.8) glassTowerFace(x, w, h, ['#FFB898', '#9A8AD0'], '#34407E', [0, 0, 0], 0);
    else {
      bg.fillStyle = '#262A48';
      bg.fillRect(x, -h, w, h + 60);
      bg.fillStyle = 'rgba(255,170,120,.55)';
      bg.fillRect(x + 2, -h + 4, 3, h);
      bg.fillStyle = 'rgba(255,255,255,.12)';
      for (let y = -h + 4; y < 0; y += 5) bg.fillRect(x, y, w, 0.8);
    }
    const acc = srnd();
    if (acc < 0.12) {
      bg.strokeStyle = '#E8302A';
      bg.lineWidth = 2;
      bg.beginPath();
      bg.moveTo(x + w * 0.3, -h);
      bg.lineTo(x + w * 0.3, -h - 26);
      bg.lineTo(x + w * 0.3 + 30, -h - 26);
      bg.moveTo(x + w * 0.3 + 22, -h - 26);
      bg.lineTo(x + w * 0.3 + 22, -h - 12);
      bg.stroke();
    } else if (acc < 0.24) {
      bg.fillStyle = srnd() < 0.5 ? '#E8402A' : '#F07A2A';
      bg.fillRect(x + 3, -h - 12, w * 0.6, 11);
      bg.fillStyle = '#7A7890';
      bg.fillRect(x + 6, -h - 1, 1.5, 2);
      bg.fillRect(x + w * 0.5, -h - 1, 1.5, 2);
    } else if (acc < 0.32) {
      bg.fillStyle = '#9A98B0';
      bg.fillRect(x + w * 0.5, -h - 14, 1, 14);
      bg.fillStyle = '#E8302A';
      bg.fillRect(x + w * 0.5 + 1, -h - 14, 7, 4);
    }
    x += w + 1 + srnd() * 8;
  }
}

// ---- Neon Harbour ----
function harbourSkyline(len: number): void {
  setSeed(61);
  const neon = ['#5FE8FF', '#FF4FA8', '#3A8AFF', '#FF86E0', '#7AF8FF'];
  for (let x = 0; x < len; ) {
    const w = 18 + srnd() * 42, h = 34 + Math.pow(srnd(), 1.2) * 84, c = choose(neon), tall = h > 90;
    bg.fillStyle = '#0A1430';
    bg.fillRect(x, -h, w, h + 60);
    bg.fillStyle = '#060C20';
    bg.fillRect(x + w * 0.66, -h, w * 0.34, h + 60);
    for (let wy = -h + 5; wy < 0; wy += 5)
      for (let wx = x + 2; wx < x + w - 3; wx += 4)
        if (srnd() < 0.28) {
          bg.fillStyle = srnd() < 0.6 ? 'rgba(140,200,255,.55)' : 'rgba(255,140,220,.5)';
          bg.fillRect(wx, wy, 2, 1.5);
        }
    if (srnd() < 0.55) {
      bg.strokeStyle = c;
      bg.lineWidth = 1.2;
      bg.globalAlpha = 0.9;
      bg.beginPath();
      bg.moveTo(x, 0);
      bg.lineTo(x, -h);
      bg.lineTo(x + w, -h);
      bg.lineTo(x + w, 0);
      bg.stroke();
      bg.globalAlpha = 1;
    }
    if (tall && srnd() < 0.6) {
      bg.fillStyle = c;
      bg.beginPath();
      bg.moveTo(x + w * 0.3, -h);
      bg.lineTo(x + w * 0.5, -h - 26);
      bg.lineTo(x + w * 0.7, -h);
      bg.fill();
    }
    if (tall && srnd() < 0.45) {
      const g = bg.createLinearGradient(0, -h, 0, -360);
      g.addColorStop(0, hexA(c, 0.35));
      g.addColorStop(1, hexA(c, 0));
      bg.fillStyle = g;
      bg.fillRect(x + w * 0.5 - 3, -360, 6, 360 - h);
    }
    if (srnd() < 0.25) {
      bg.fillStyle = hexA(choose(neon), 0.85);
      bg.fillRect(x + 2, -h + 8, 3, Math.min(h - 12, 40));
    }
    x += w + srnd() * 5;
  }
}

// ---- Mega-City ----
function megaBlock(look: ThemeLook, x: number, w: number, h: number, base: string, hz: number, num: number | null, fs: number): void {
  const sky = hex(look.sky[2]);
  const c = css(mix(hex(base), sky, hz)), d = css(mix(mix(hex(base), [0, 0, 0], 0.45), sky, hz));
  bg.fillStyle = c;
  bg.fillRect(x, -h, w * 0.72, h + 60);
  bg.fillStyle = d;
  bg.fillRect(x + w * 0.72, -h, w * 0.28, h + 60);
  bg.fillStyle = css(mix(mix(hex(base), [0, 0, 0], 0.3), sky, hz));
  for (let y = -h + 4; y < 0; y += 4) bg.fillRect(x + 1, y, w * 0.72 - 2, 1.2);
  for (let y = -h + 6; y < 0; y += 4) {
    if (srnd() >= 0.45) continue;
    for (let wx = x + 2; wx < x + w * 0.7; wx += 3)
      if (srnd() < 0.55) {
        bg.fillStyle = `rgba(255,${200 + srnd() * 40},${120 + srnd() * 80},${0.75 - hz * 0.5})`;
        bg.fillRect(wx, y, 1.6, 1.4);
      }
  }
  if (srnd() < 0.7) {
    const py = -h * (0.3 + srnd() * 0.5), side = srnd() < 0.5;
    bg.fillStyle = c;
    bg.fillRect(side ? x - 10 : x + w, py, 10, 3);
  }
  bg.fillStyle = d;
  bg.fillRect(x + w * 0.2, -h - 6, w * 0.3, 6);
  if (num !== null) {
    bg.fillStyle = pick(PRIMARY, num);
    bg.globalAlpha = 1 - hz * 0.5;
    bg.font = `900 ${fs}px sans-serif`;
    bg.fillText(String(num).padStart(2, '0'), x + 4, -h + fs + 3);
    bg.globalAlpha = 1;
  }
}

function megaFar(len: number, look: ThemeLook): void {
  setSeed(71);
  let n = 3;
  for (let x = 40; x < len - 60; ) {
    const w = 90 + srnd() * 60, h = 96 + srnd() * 14;
    megaBlock(look, x, w, h, pick(['#4E5E78', '#5A6E84', '#3E4A62'], n), 0.45, n++, 13);
    if (srnd() < 0.45) {
      const hx = x + w + 8, hh = 60 + srnd() * 50, c = choose(['#FF4FA8', '#5FE8FF', '#FFC21F']);
      const g = bg.createLinearGradient(0, -hh - 40, 0, 0);
      g.addColorStop(0, hexA(c, 0.8));
      g.addColorStop(1, hexA(c, 0.1));
      bg.fillStyle = g;
      bg.fillRect(hx, -hh - 40, 6, hh + 40);
    }
    x += w + 90 + srnd() * 160;
  }
}

function megaBack(len: number, look: ThemeLook): void {
  setSeed(73);
  let n = 20;
  for (let x = 0; x < len; ) {
    const w = 70 + srnd() * 50, h = 92 + srnd() * 20;
    megaBlock(look, x, w, h, pick(['#5A6E8A', '#6E7E96', '#4A5A74'], n), 0.2, n++, 16);
    x += w + 200 + srnd() * 260;
  }
}

function sprawl(len: number): void {
  setSeed(77);
  for (let x = 0; x < len; ) {
    const w = 6 + srnd() * 22, h = 6 + Math.pow(srnd(), 2) * 34, c = choose(['#3A3430', '#4A3E36', '#2E3436', '#3E2E2A', '#344038']), slant = srnd() < 0.3;
    bg.fillStyle = c;
    bg.beginPath();
    bg.moveTo(x, 60);
    bg.lineTo(x, -h);
    bg.lineTo(x + w, slant ? -h + 4 : -h);
    bg.lineTo(x + w, 60);
    bg.fill();
    if (srnd() < 0.35) {
      bg.fillStyle = choose(['#6A4030', '#3A5A58', '#5A5030']);
      bg.fillRect(x + 1, -h * 0.6, w * 0.5, h * 0.3);
    }
    for (let wy = -h + 3; wy < -2; wy += 5)
      if (srnd() < 0.3) {
        bg.fillStyle = srnd() < 0.4 ? 'rgba(255,190,110,.7)' : '#141210';
        bg.fillRect(x + 2, wy, 2, 2);
      }
    if (srnd() < 0.06) {
      bg.fillStyle = choose(['#FF4FA8', '#5FE8FF', '#FFC21F']);
      bg.fillRect(x + 1, -h - 4, w * 0.6, 3);
    }
    x += w + (srnd() < 0.2 ? 1 : 0);
  }
}

// ---- Neo-Tokyo ----
function tokyoSkyline(len: number): void {
  setSeed(81);
  const names = ['SORAKA', 'TOKUGEN', 'KAZEDA', 'MIROKU'];
  for (let x = 0; x < len; ) {
    const w = 14 + srnd() * 36, h = 30 + Math.pow(srnd(), 1.3) * 80;
    bg.fillStyle = '#2C1016';
    bg.fillRect(x, -h, w, h + 60);
    bg.fillStyle = '#1E0A0E';
    bg.fillRect(x + w * 0.66, -h, w * 0.34, h + 60);
    for (let wy = -h + 5; wy < 0; wy += 5)
      for (let wx = x + 2; wx < x + w - 3; wx += 4)
        if (srnd() < 0.25) {
          bg.fillStyle = srnd() < 0.7 ? 'rgba(255,90,80,.45)' : 'rgba(255,230,200,.45)';
          bg.fillRect(wx, wy, 2, 1.5);
        }
    if (srnd() < 0.3) {
      bg.fillStyle = srnd() < 0.7 ? '#FF2A3A' : '#FFFFFF';
      bg.fillRect(x + 2, -h + 6, 3, Math.min(h - 10, 34));
    }
    if (h > 80 && w > 26 && srnd() < 0.35) {
      const cx = x + w * 0.35, cy = -h + 14, kind = Math.floor(srnd() * 4), col = choose(['#FFFFFF', '#5FE8FF', '#FFC21F']);
      bg.strokeStyle = col;
      bg.fillStyle = col;
      bg.lineWidth = 1.5;
      if (kind === 0) {
        bg.beginPath();
        bg.arc(cx, cy, 6, 0, Math.PI * 2);
        bg.stroke();
        bg.fillRect(cx - 8, cy - 0.75, 16, 1.5);
      }
      if (kind === 1) {
        for (let k = 0; k < 3; k++) {
          bg.beginPath();
          bg.moveTo(cx - 6, cy - 4 + k * 4);
          bg.lineTo(cx, cy - 7 + k * 4);
          bg.lineTo(cx + 6, cy - 4 + k * 4);
          bg.stroke();
        }
      }
      if (kind === 2) {
        bg.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          bg.lineTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6);
        }
        bg.closePath();
        bg.stroke();
        bg.fillRect(cx - 1, cy - 1, 2, 2);
      }
      if (kind === 3) {
        bg.font = '700 7px sans-serif';
        bg.fillText(choose(names), x + 2, cy + 3);
      }
    }
    if (srnd() < 0.04) {
      const tx = x + w + 6;
      bg.strokeStyle = '#E8302A';
      bg.lineWidth = 2;
      bg.beginPath();
      bg.moveTo(tx - 16, 0);
      bg.lineTo(tx, -150);
      bg.lineTo(tx + 16, 0);
      bg.moveTo(tx - 10, -50);
      bg.lineTo(tx + 10, -50);
      bg.moveTo(tx - 6, -100);
      bg.lineTo(tx + 6, -100);
      bg.stroke();
      bg.fillStyle = '#FFFFFF';
      bg.fillRect(tx - 6, -58, 12, 6);
      x += 30;
    }
    x += w + srnd() * 4;
  }
}

function tokyoMid(len: number): void {
  setSeed(83);
  for (let x = 0; x < len; ) {
    const w = 16 + srnd() * 40, h = 18 + Math.pow(srnd(), 1.4) * 56;
    bg.fillStyle = '#12060A';
    bg.fillRect(x, -h, w, h + 60);
    bg.fillStyle = '#0A0306';
    bg.fillRect(x + w * 0.66, -h, w * 0.34, h + 60);
    for (let wy = -h + 5; wy < 0; wy += 6)
      for (let wx = x + 2; wx < x + w - 3; wx += 5)
        if (srnd() < 0.2) {
          bg.fillStyle = srnd() < 0.75 ? 'rgba(255,70,70,.75)' : 'rgba(255,235,210,.75)';
          bg.fillRect(wx, wy, 2, 2);
        }
    if (srnd() < 0.2) {
      bg.fillStyle = '#FF2A3A';
      bg.fillRect(x + 2, -h - 12, 3, 22);
    }
    x += w + srnd() * 3;
  }
}

/** The strip painters by name. Mega-City's blocks fade into the theme's sky, so they take the look. */
export const STRIPS: Readonly<Record<StripName, (len: number, look: ThemeLook) => void>> = {
  glassBack,
  glassMid,
  bladeBack,
  bladeMid,
  harbourSkyline,
  megaFar,
  megaBack,
  sprawl,
  tokyoSkyline,
  tokyoMid,
};
