/** Mega-City: the Hall of Justice, the megaway, an iso-block, the banners and the resyk plant, with shacks between. */
import { bg, cyl, glowDisc, hexA, pick, plume, poly } from '../pen';
import type { District } from './district';

/** The shanty town that fills the ground between the big buildings. */
function shacks(many = false): void {
  const n = many ? 12 : 10;
  for (let i = 0; i < n; i++) {
    const x = -350 + i * (many ? 60 : 72), h = 26 + ((i * 41) % 60), c = pick(['#3A3430', '#4A3E36', '#2E3436', '#3E2E2A'], i);
    poly([[x, 0], [x, -h], [x + 30, -h - (i % 3) * 6], [x + 54, -h + 4], [x + 54, 0]], c);
    if (i % 3 === 0) {
      bg.fillStyle = pick(['#6A4030', '#3A5A58'], i);
      bg.fillRect(x + 6, -h * 0.6, 20, h * 0.3);
    }
    for (let k = 0; k < 3; k++) {
      bg.fillStyle = (i + k) % 3 ? '#141210' : 'rgba(255,190,110,.8)';
      bg.fillRect(x + 8 + k * 14, -h + 10, 7, 6);
    }
    if (many && i % 2) {
      bg.fillStyle = pick(['#FF4FA8', '#5FE8FF', '#FFC21F'], i);
      bg.fillRect(x + 4, -h - 16, 40, 8);
      poly([[x - 6, -h * 0.5], [x + 60, -h * 0.5], [x + 52, -h * 0.5 - 10], [x + 2, -h * 0.5 - 10]], pick(['#8A3A2A', '#2A5A6A', '#6A5A2A'], i));
    }
  }
}

function hall(t: number): void {
  bg.save();
  bg.scale(1.35, 1.35);
  poly([[-220, 0], [-190, -60], [190, -60], [220, 0]], '#3E4A60');
  poly([[190, -60], [220, 0], [236, -10], [206, -70]], '#222A38');
  poly([[-150, -60], [-130, -150], [130, -150], [150, -60]], '#4E5C76');
  poly([[130, -150], [150, -60], [166, -70], [146, -160]], '#2A3446');
  poly([[-70, -150], [-60, -280], [60, -280], [70, -150]], '#5E6E8A');
  poly([[60, -280], [70, -150], [84, -158], [74, -288]], '#323E52');
  for (let y = -270; y < -60; y += 12) {
    bg.fillStyle = 'rgba(255,214,140,.7)';
    bg.fillRect(-52, y, 6, 4);
    bg.fillRect(46, y, 6, 4);
  }
  const wy = -280;
  for (const s of [-1, 1])
    poly([[s * 20, wy], [s * 210, wy - 60], [s * 186, wy - 30], [s * 230, wy - 34], [s * 176, wy - 4], [s * 200, wy + 2], [s * 60, wy + 20]], s < 0 ? '#FFC21F' : '#C8901A');
  poly([[-22, wy + 10], [-18, wy - 50], [0, wy - 74], [18, wy - 50], [22, wy + 10]], '#FFC21F');
  poly([[0, wy - 74], [18, wy - 50], [22, wy + 10], [0, wy + 10]], '#C8901A');
  const by = -250, bw = 54;
  poly([[-bw, by], [-bw * 0.35, by - 14], [0, by + 4], [bw * 0.35, by - 14], [bw, by], [bw * 0.8, by + 70], [0, by + 110], [-bw * 0.8, by + 70]], '#FFC21F');
  poly([[0, by + 4], [bw * 0.35, by - 14], [bw, by], [bw * 0.8, by + 70], [0, by + 110]], '#C8901A');
  for (let k = 0; k < 3; k++)
    poly([[-bw * 0.66, by + 24 + k * 20], [bw * 0.66, by + 24 + k * 20], [bw * 0.62, by + 32 + k * 20], [-bw * 0.62, by + 32 + k * 20]], '#6A4410');
  bg.restore();
  for (const k of [-1, 1]) {
    const a = Math.sin(t * 0.5 + k) * 0.45, g = bg.createLinearGradient(k * 200, -80, k * 200 + Math.sin(a) * 500, -900);
    g.addColorStop(0, 'rgba(255,250,220,.3)');
    g.addColorStop(1, 'rgba(255,250,220,0)');
    poly([[k * 200 - 5, -80], [k * 200 + 5, -80], [k * 200 + Math.sin(a) * 500 + 50, -900], [k * 200 + Math.sin(a) * 500 - 50, -900]], g);
  }
}

function megaway(t: number): void {
  for (const x of [-280, -100, 80, 260]) poly([[x - 10, 0], [x - 10, -150], [x + 10, -150], [x + 10, 0]], '#3A4250');
  poly([[-380, -160], [380, -160], [380, -146], [-380, -146]], '#6A7488');
  poly([[-380, -146], [380, -146], [380, -140], [-380, -140]], '#2A303C');
  for (let i = 0; i < 20; i++) {
    const dir = i % 2 ? 1 : -1, x = ((((i * 53 + t * 130 * dir) % 760) + 760) % 760) - 380;
    bg.fillStyle = dir > 0 ? '#FF3A2A' : '#FFF1D6';
    bg.fillRect(x, -156 + (i % 2) * 6, 9, 3);
  }
  shacks();
}

function isoBlock(t: number): void {
  poly([[-150, 0], [-150, -260], [130, -260], [130, 0]], '#4A5262');
  poly([[130, 0], [130, -260], [180, -290], [180, -30]], '#262C38');
  poly([[-150, -260], [-100, -290], [180, -290], [130, -260]], '#6A7488');
  for (const [x, y] of [[-150, -260], [130, -260], [-150, -6], [130, -6]] as const) {
    glowDisc(x, y, 40, 'rgba(255,250,220,A)', 0.5);
    bg.fillStyle = '#FFF8E0';
    bg.fillRect(x - 4, y - 4, 8, 8);
  }
  const a = t * 0.6, hx = Math.cos(a) * 220, hy = -200 + Math.sin(a) * 40;
  bg.fillStyle = '#1A1E28';
  bg.fillRect(hx - 18, hy, 36, 12);
  bg.fillStyle = Math.sin(t * 10) > 0 ? '#FF3030' : '#3060FF';
  bg.fillRect(hx - 4, hy - 4, 8, 3);
  const g = bg.createLinearGradient(hx, hy + 12, hx, 0);
  g.addColorStop(0, 'rgba(255,250,220,.3)');
  g.addColorStop(1, 'rgba(255,250,220,0)');
  poly([[hx - 4, hy + 12], [hx + 4, hy + 12], [hx + 40, 0], [hx - 40, 0]], g);
  shacks();
}

function banners(t: number): void {
  const signs = [[-240, 300, '#FF4FA8', 'rgba(255,79,168,A)'], [-20, 260, '#5FE8FF', 'rgba(95,232,255,A)'], [200, 320, '#FFC21F', 'rgba(255,194,31,A)']] as const;
  for (const [x, h, c, glow] of signs) {
    poly([[x - 6, 0], [x - 6, -h * 0.6], [x + 6, -h * 0.6], [x + 6, 0]], '#2A2E38');
    const p = 0.65 + Math.sin(t * 2 + x) * 0.2, g = bg.createLinearGradient(0, -h, 0, -h * 0.6);
    g.addColorStop(0, hexA(c, 0.9 * p));
    g.addColorStop(1, hexA(c, 0.3 * p));
    bg.fillStyle = g;
    bg.fillRect(x - 16, -h, 32, h * 0.4);
    bg.fillStyle = 'rgba(255,255,255,.6)';
    for (let k = 0; k < 5; k++) bg.fillRect(x - 10, -h + 10 + k * h * 0.07, 20 * (((k * 0.37) % 1) + 0.3), 4);
    glowDisc(x, -h * 0.8, 70, glow, 0.25);
  }
  shacks();
}

function resyk(t: number): void {
  poly([[-260, 0], [-260, -120], [200, -120], [200, 0]], '#3E4656');
  for (let i = 0; i < 6; i++) poly([[-260 + i * 76, -120], [-222 + i * 76, -150], [-184 + i * 76, -120]], i % 2 ? '#4E5868' : '#36404E');
  for (const [x, h] of [[120, 230], [160, 270], [200, 200]] as const) {
    cyl(x, 26, h, '#4A3A36', 0, 'flat');
    bg.fillStyle = '#E8302A';
    bg.fillRect(x, -h + 16, 26, 6);
    plume(x + 13, -h, t + x * 0.1, '#3A3A42', 8, 1.6, 1.1, 0.3);
  }
  poly([[-260, -60], [-360, -20], [-350, -10], [-260, -48]], '#5A6272');
  bg.fillStyle = '#FFC21F';
  for (let i = 0; i < 8; i++) bg.fillRect(-250 + i * 56, -100, 30, 8);
  glowDisc(-80, -40, 160, 'rgba(255,140,60,A)', 0.15);
}

export const DREDD: readonly District[] = [hall, megaway, isoBlock, banners, resyk];
