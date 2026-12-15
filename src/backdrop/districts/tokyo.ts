/** Neo-Tokyo: the crater dome, the motorway, the stadium, the neon blocks and the capsule towers. */
import { bg, box, glowDisc, poly, windows } from '../pen';
import type { District } from './district';

function crater(t: number): void {
  poly([[-360, 0], [-280, -60], [-160, -20], [160, -20], [280, -64], [360, 0]], '#2A1014');
  poly([[-160, -20], [160, -20], [120, 0], [-120, 0]], '#0A0406');
  const p = 0.6 + Math.sin(t * 1.4) * 0.15;
  glowDisc(0, -40, 200, 'rgba(255,240,230,A)', 0.3 * p);
  for (let i = 0; i < 8; i++) {
    const a0 = Math.PI - (i * Math.PI) / 8, a1 = Math.PI - ((i + 1) * Math.PI) / 8;
    poly([[0, -10], [Math.cos(a0) * 110, -10 - Math.sin(a0) * 80], [Math.cos(a1) * 110, -10 - Math.sin(a1) * 80]], i < 4 ? '#F4EEF0' : '#B8AEB8');
  }
}

function motorway(t: number): void {
  for (const x of [-280, -100, 80, 260]) poly([[x - 8, 0], [x - 8, -110], [x + 8, -110], [x + 8, 0]], '#2A1418');
  poly([[-380, -120], [380, -120], [380, -108], [-380, -108]], '#3A2028');
  for (let i = 0; i < 10; i++) {
    const x = ((i * 83 + t * 260) % 820) - 410;
    const g = bg.createLinearGradient(x - 120, 0, x, 0);
    g.addColorStop(0, 'rgba(255,30,50,0)');
    g.addColorStop(1, 'rgba(255,40,60,.95)');
    bg.fillStyle = g;
    bg.fillRect(x - 120, -118 + (i % 2) * 5, 120, 3);
    bg.fillStyle = '#FFF';
    bg.fillRect(x, -119 + (i % 2) * 5, 4, 4);
  }
  for (let i = 0; i < 9; i++) {
    const x = -340 + i * 80, h = 40 + ((i * 37) % 60);
    box(x, 60, h, 18, '#1A0A10');
    windows(x + 4, 52, -h + 6, -6, 8, 9, i, 0.5, ['#FF5A50', '#FFE0D0']);
  }
}

function stadium(t: number): void {
  poly([[-260, 0], [-230, -90], [230, -90], [260, 0]], '#3A2028');
  poly([[-200, -90], [-190, -60], [190, -60], [200, -90]], '#1A0A10');
  for (let i = 0; i < 12; i++) poly([[-230 + i * 40, -90], [-226 + i * 40, -130 - (i % 3) * 10], [-222 + i * 40, -90]], '#4A2A30');
  bg.strokeStyle = '#E8302A';
  bg.lineWidth = 3;
  bg.strokeRect(200, -300, 12, 300);
  const a = Math.sin(t * 0.2) * 0.3;
  bg.save();
  bg.translate(206, -300);
  bg.rotate(a);
  bg.strokeRect(-150, -10, 260, 10);
  bg.restore();
  for (const x of [-240, 240]) {
    bg.fillStyle = Math.sin(t * 3 + x) > 0 ? '#FF3030' : '#4A1010';
    bg.fillRect(x, -100, 8, 6);
  }
}

function neon(): void {
  for (let i = 0; i < 8; i++) {
    const x = -330 + i * 86, h = 90 + ((i * 47) % 80);
    box(x, 70, h, 22, '#1A0A10');
    windows(x + 4, 62, -h + 8, -8, 9, 10, i, 0.5, ['#FF5A50', '#FFE0D0']);
    bg.fillStyle = i % 3 ? '#FF2A3A' : '#FFFFFF';
    bg.globalAlpha = 0.9;
    bg.fillRect(x + 54, -h - 60, 12, 80);
    bg.globalAlpha = 1;
    bg.fillStyle = '#1A0A10';
    for (let k = 0; k < 4; k++) bg.fillRect(x + 57, -h - 54 + k * 18, 6, 10);
    glowDisc(x + 60, -h - 20, 50, 'rgba(255,40,60,A)', 0.25);
  }
}

function capsule(t: number): void {
  for (let i = 0; i < 5; i++) {
    const x = -300 + i * 140;
    box(x, 100, 70 + (i % 2) * 40, 30, '#2A1418');
    for (let k = 0; k < 4; k++) {
      bg.fillStyle = '#4A2A30';
      bg.beginPath();
      bg.arc(x + 20 + k * 22, -30 - (i % 2) * 20, 8, 0, Math.PI * 2);
      bg.fill();
    }
  }
  const bx = ((t * 200) % 900) - 450;
  bg.fillStyle = '#E8302A';
  bg.fillRect(bx, -10, 26, 8);
  const g = bg.createLinearGradient(bx - 200, 0, bx, 0);
  g.addColorStop(0, 'rgba(255,40,60,0)');
  g.addColorStop(1, 'rgba(255,40,60,.9)');
  bg.fillStyle = g;
  bg.fillRect(bx - 200, -8, 200, 3);
}

export const TOKYO: readonly District[] = [crater, motorway, stadium, neon, capsule];
