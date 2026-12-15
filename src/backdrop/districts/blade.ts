/** Rain City: the stepped pyramid, the flare stacks, the advert screens, the police tower and the night market. */
import { text2d } from '../../letters/text2d';
import { bg, box, cyl, dk, flame, glowDisc, pick, plume, poly, windows } from '../pen';
import type { District } from './district';

function pyramid(t: number): void {
  const cx = -40, w = 640, h = 290, st = 8;
  for (let s = 0; s < st; s++) {
    const y0 = (-s * h) / st, y1 = (-(s + 1) * h) / st, w0 = w * (1 - s / st), w1 = w * (1 - (s + 1) / st) + 12;
    poly([[cx - w0 / 2, y0], [cx - w1 / 2, y1], [cx, y1], [cx, y0]], '#5A3E22');
    poly([[cx, y0], [cx, y1], [cx + w1 / 2, y1], [cx + w0 / 2, y0]], '#1E140C');
    windows(cx - w0 / 2 + 8, w0 / 2 - 8, y1 + 5, y0 - 3, 8, 9, s, 0.55, ['#FFB060', '#FFE0A0']);
    windows(cx + 6, w0 / 2 - 14, y1 + 5, y0 - 3, 8, 9, s + 9, 0.18, ['#AA6A30', '#FFB060']);
  }
  glowDisc(cx, -h, 80, 'rgba(255,200,140,A)', 0.4);
  const a = Math.sin(t * 0.4) * 0.6;
  for (const k of [-1, 1]) {
    const g = bg.createLinearGradient(cx, -h, cx + k * 300 + a * 200, -900);
    g.addColorStop(0, 'rgba(220,235,255,.22)');
    g.addColorStop(1, 'rgba(220,235,255,0)');
    poly([[cx - 4, -h], [cx + 4, -h], [cx + k * 300 + a * 200 + 46, -900], [cx + k * 300 + a * 200 - 46, -900]], g);
  }
  cyl(300, 18, 150, '#141A24', 0, 'flat');
  const b = Math.pow(Math.max(0, Math.sin(t * 0.8)), 6);
  flame(309, -150, 14 + b * 50, t, 2);
  glowDisc(309, -170, 40 + b * 150, 'rgba(255,140,50,A)', 0.3 + b * 0.45);
}

function stacks(t: number): void {
  for (let i = 0; i < 8; i++) {
    const x = -330 + i * 92, h = 130 + ((i * 53) % 120);
    box(x - 24, 56, 50 + (i % 3) * 24, 24, '#121822');
    cyl(x, 18, h, '#1A2230', 0, 'flat');
    bg.fillStyle = '#2A3240';
    bg.fillRect(x - 3, -h, 24, 5);
    const burst = Math.pow(Math.max(0, Math.sin(t * 0.7 + i * 1.7)), 6);
    flame(x + 9, -h, 12 + burst * 52, t, i);
    glowDisc(x + 9, -h - 20, 34 + burst * 160, 'rgba(255,140,50,A)', 0.22 + burst * 0.5);
  }
}

type Advert = (x: number, y: number, w: number, h: number, t: number) => void;

const shalliGames: Advert = (x, y, w, h) => {
  bg.fillStyle = '#120A20';
  bg.fillRect(x, y, w, h);
  text2d(bg, 'SHALLI', x + w / 2, y + h * 0.26, h * 0.16, { anchor: 'middle' });
  text2d(bg, 'GAMES', x + w / 2, y + h * 0.5, h * 0.16, { anchor: 'middle' });
  glowDisc(x + w / 2, y + h * 0.4, w * 0.7, 'rgba(255,194,31,A)', 0.18);
};

const protector: Advert = (x, y, w, h, t) => {
  const g = bg.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#0A1E4A');
  g.addColorStop(1, '#3A0A3A');
  bg.fillStyle = g;
  bg.fillRect(x, y, w, h);
  bg.fillStyle = 'rgba(255,255,255,.7)';
  for (let i = 0; i < 14; i++) bg.fillRect(x + ((i * 37 + t * 40) % w), y + ((i * 23) % h), 2, 2);
  const sx = x + w * 0.5, sy = y + h * 0.45 + Math.sin(t * 2) * 6;
  poly([[sx - 34, sy - 5], [sx + 26, sy - 6], [sx + 44, sy], [sx + 26, sy + 6], [sx - 34, sy + 5]], '#D6DBE6');
  poly([[sx - 10, sy], [sx - 28, sy - 24], [sx - 36, sy - 24], [sx - 22, sy]], '#BFC7D4');
  poly([[sx + 6, sy - 6], [sx + 20, sy - 6], [sx + 26, sy - 2], [sx + 10, sy - 2]], '#FFC21F');
  bg.fillStyle = '#FF4FA8';
  bg.fillRect(sx - 30, sy, 56, 2);
  flame(sx - 36, sy + 4, 10, t, 7);
  text2d(bg, 'PROTECTOR', x + w / 2, y + h * 0.76, h * 0.08, { anchor: 'middle' });
};

const shards: Advert = (x, y, w, h, t) => {
  bg.fillStyle = '#1A0E2E';
  bg.fillRect(x, y, w, h);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.3, r = 18 + ((t * 20 + i * 9) % 40);
    const cx = x + w / 2 + Math.cos(a) * r, cy = y + h * 0.42 + Math.sin(a) * r * 0.8;
    poly([[cx - 8, cy - 6], [cx + 6, cy - 9], [cx + 9, cy + 4], [cx - 4, cy + 8]], i % 2 ? '#B45CFF' : '#5FE8FF');
  }
  text2d(bg, 'SHARDS', x + w / 2, y + h * 0.78, h * 0.09, { anchor: 'middle' });
};

const dontPanic: Advert = (x, y, w, h, t) => {
  bg.fillStyle = '#0E1A2A';
  bg.fillRect(x, y, w, h);
  bg.globalAlpha = 0.85 + Math.sin(t * 2) * 0.1;
  const hh = h * 0.17, pink = { face: '#FF6A9A', edge: '#4A1030' };
  text2d(bg, 'DON', x + w * 0.1, y + h * 0.2, hh, pink);
  const ax = x + w * 0.1 + (hh / 1.3) * 1.28 * 3;
  poly([[ax, y + h * 0.2], [ax + hh * 0.2, y + h * 0.2], [ax + hh * 0.12, y + h * 0.2 + hh * 0.35], [ax + hh * 0.02, y + h * 0.2 + hh * 0.35]], '#FF6A9A');
  text2d(bg, 'T', ax + hh * 0.32, y + h * 0.2, hh, pink);
  text2d(bg, 'PANIC', x + w / 2, y + h * 0.48, hh, { anchor: 'middle', ...pink });
  bg.globalAlpha = 1;
  glowDisc(x + w / 2, y + h * 0.45, w * 0.8, 'rgba(255,106,154,A)', 0.16);
};

function screens(t: number): void {
  const ads = [shalliGames, protector, shards, dontPanic];
  const frames = [[-300, 130, 250], [-110, 150, 290], [100, 120, 230], [250, 100, 190]] as const;
  frames.forEach(([x, w, h], k) => {
    box(x, w, h, 34, '#0E1320');
    pick(ads, k)(x + 8, -h + 14, w - 16, h - 40, t);
    bg.fillStyle = 'rgba(0,0,0,.2)';
    for (let y = -h + 14; y < -26; y += 4) bg.fillRect(x + 8, y, w - 16, 1.2);
  });
}

function police(t: number): void {
  for (let s = 0; s < 5; s++) box(-90 + s * 14, 180 - s * 28, 80 + s * 30, 34 - s * 3, '#2E241C', -s * 60 - (s ? 20 : 0));
  windows(-80, 160, -300, -10, 12, 14, 3, 0.4, ['#9AC8FF', '#FFE0A0']);
  poly([[-40, -320], [40, -320], [50, -330], [-30, -330]], '#4A3A2C');
  bg.fillStyle = Math.sin(t * 6) > 0 ? '#3A8AFF' : '#FF3A3A';
  bg.fillRect(-4, -344, 8, 8);
  glowDisc(0, -340, 40, 'rgba(120,170,255,A)', 0.4);
  box(160, 160, 70, 40, '#241A14');
  box(-300, 150, 90, 40, '#2A2018');
  windows(-290, 140, -80, -10, 12, 14, 7, 0.4);
}

function market(t: number): void {
  for (let i = 0; i < 9; i++) {
    const x = -320 + i * 74, c = pick(['#FF4FA8', '#5FE8D8', '#FFB060'], i), lift = (i % 3) * 20;
    box(x, 60, 50 + lift, 20, '#241A14');
    poly([[x - 6, -40 - lift], [x + 30, -60 - lift], [x + 66, -40 - lift]], dk(c, 0.55));
    bg.fillStyle = c;
    bg.fillRect(x - 6, -42 - lift, 72, 3);
    bg.fillStyle = c;
    bg.globalAlpha = 0.8;
    bg.fillRect(x + 4, -140 - (i % 2) * 40, 10, 80);
    bg.globalAlpha = 1;
    bg.fillStyle = '#1A1210';
    for (let k = 0; k < 4; k++) bg.fillRect(x + 6, -132 - (i % 2) * 40 + k * 18, 6, 8);
  }
  plume(-150, -60, t, '#6A5A50', 6, 1, 0.7);
  plume(120, -60, t + 4, '#6A5A50', 6, 1, 0.7);
}

export const BLADE: readonly District[] = [pyramid, stacks, screens, police, market];
