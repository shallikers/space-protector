/** City of Glass: glass rooftops with red runner routes, a tower, billboards, a zip line and a crane. */
import { bg, box, glassBox, poly } from '../pen';
import type { District } from './district';

function redRoute(width: number, path: readonly (readonly [number, number])[], moves: readonly number[] = []): void {
  bg.strokeStyle = '#E8302A';
  bg.lineWidth = width;
  bg.beginPath();
  path.forEach(([x, y], i) => (i === 0 || moves.includes(i) ? bg.moveTo(x, y) : bg.lineTo(x, y)));
  bg.stroke();
}

function rooftops(): void {
  glassBox(-340, 220, 80, 40);
  glassBox(-90, 170, 120, 40, 0, true);
  glassBox(100, 120, 70, 36);
  glassBox(240, 110, 100, 36, 0, true);
  for (const [x, y] of [[-320, -84], [-260, -84], [-60, -124], [120, -74], [260, -104]] as const) box(x, 30, 18, 14, '#D8D8E4', y);
  for (const x of [-200, -170]) poly([[x, -84], [x + 24, -84], [x + 30, -98], [x + 6, -98]], '#3A5AA8');
  redRoute(6, [[-330, -94], [-110, -94], [-110, -132], [60, -132]]);
  redRoute(4, [[0, -124], [0, -230], [140, -230], [110, -230], [110, -190]], [3]);
  bg.fillStyle = '#E8302A';
  bg.fillRect(104, -190, 12, 10);
}

function tower(): void {
  box(-90, 180, 320, 50, '#E8EEF2');
  const g = bg.createLinearGradient(-80, -310, 80, 0);
  g.addColorStop(0, '#9CCAF0');
  g.addColorStop(0.5, '#4A8AC8');
  g.addColorStop(1, '#2A5A90');
  bg.fillStyle = g;
  bg.fillRect(-80, -310, 160, 300);
  bg.fillStyle = 'rgba(255,255,255,.5)';
  for (let y = -300; y < 0; y += 16) bg.fillRect(-80, y, 160, 1.5);
  for (let x = -80; x < 80; x += 26) bg.fillRect(x, -310, 1.5, 300);
  poly([[-80, -310], [-20, -310], [80, -200], [80, -150]], 'rgba(255,255,255,.18)');
  poly([[-2, -320], [0, -400], [2, -320]], '#C8D0D8');
  box(140, 160, 120, 40, '#DDE4EA');
  box(-300, 170, 150, 40, '#E2E8EE');
  bg.fillStyle = '#E02A2A';
  bg.fillRect(-300, -150, 170, 6);
}

function billboards(): void {
  glassBox(-300, 180, 110, 36);
  glassBox(-60, 200, 90, 36, 0, true);
  glassBox(180, 150, 130, 36);
  const boards = [[-280, -114, 140, '#E8402A'], [-40, -94, 160, '#F07A2A'], [200, -134, 110, '#2A5AC8']] as const;
  for (const [x, y, w, c] of boards) {
    poly([[x, y - 66], [x + w, y - 66], [x + w, y - 4], [x, y - 4]], c);
    bg.fillStyle = 'rgba(255,255,255,.85)';
    bg.fillRect(x + 12, y - 54, w * 0.5, 9);
    bg.fillRect(x + 12, y - 38, w * 0.7, 5);
  }
}

function route(): void {
  glassBox(-340, 150, 110, 40);
  glassBox(-150, 120, 150, 40, 0, true);
  glassBox(20, 140, 120, 40);
  glassBox(210, 130, 160, 40, 0, true);
  poly([[-190, -112], [-150, -152], [-150, -142], [-180, -112]], '#E8302A');
  poly([[-30, -152], [20, -122], [20, -114], [-30, -144]], '#E8302A');
  bg.strokeStyle = '#3A3E44';
  bg.lineWidth = 2;
  bg.beginPath();
  bg.moveTo(-100, -240);
  bg.lineTo(260, -172);
  bg.stroke();
  poly([[-104, -250], [-96, -250], [-96, -152], [-104, -152]], '#9AA0A8');
}

function crane(t: number): void {
  glassBox(-220, 220, 130, 40);
  bg.strokeStyle = '#E8302A';
  bg.lineWidth = 3;
  bg.strokeRect(100, -360, 14, 360);
  bg.beginPath();
  for (let y = -360; y < 0; y += 18) {
    bg.moveTo(100, y);
    bg.lineTo(114, y + 18);
  }
  bg.stroke();
  const a = Math.sin(t * 0.15) * 0.25;
  bg.save();
  bg.translate(107, -360);
  bg.rotate(a);
  bg.strokeRect(-80, -12, 300, 12);
  bg.fillStyle = '#7A8088';
  bg.fillRect(-80, -12, 40, 24);
  bg.strokeStyle = '#3A3E44';
  bg.lineWidth = 1.5;
  bg.beginPath();
  bg.moveTo(190, 0);
  bg.lineTo(190, 110);
  bg.stroke();
  bg.fillStyle = '#E8302A';
  bg.fillRect(184, 110, 12, 10);
  bg.restore();
  glassBox(160, 150, 90, 40, 0, true);
}

export const GLASS: readonly District[] = [rooftops, tower, billboards, route, crane];
