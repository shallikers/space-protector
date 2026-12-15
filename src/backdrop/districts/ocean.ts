/** Alien Ocean: a starship plunging into the sea, a glowing reef, sea stacks, a habitat and sea arches. */
import { archBand, bg, box, css, cyl, dk, glowDisc, hex, mix, pick, plume, poly, reflect, rock } from '../pen';
import type { District } from './district';

function starship(t: number): void {
  bg.save();
  bg.scale(1.6, 1.6);
  bg.translate(20, -40);
  bg.rotate(-0.68);
  // an egg-shaped hull: blunt and wide at the engine end, tapering to the nose in the sea
  const rx = 300, ry = 125, egg = 0.28, N = 28, L = hex('#8A96A8'), D = hex('#161A22');
  const P = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    return [Math.cos(a) * rx, Math.sin(a) * ry * (1 + egg * Math.cos(a)), a] as const;
  });
  const I = P.map(([x, y]) => [x * 0.6 + 10, y * 0.45 - ry * 0.2] as const);
  // the thrusters keep their size: they sit out at the hull's side, where the egg is widest
  const side = ry * (1 + egg * 0.6) * 0.8 - 70 * 0.7;
  for (const s of [-1, 1]) {
    const o = s * side;
    poly([[150, o + s * 70 * 0.7], [250, o + s * 70 * 1.9], [292, o + s * 70 * 1.9], [230, o + s * 70 * 0.6]], s < 0 ? '#5A6478' : '#2A303C');
  }
  for (const s of [-1, 1]) {
    const o = s * side, ny = o + s * 70 * 1.35;
    poly([[170, ny - 22], [330, ny - 26], [340, ny], [330, ny + 26], [170, ny + 22]], s < 0 ? '#4E586A' : '#262C38');
    poly([[190, o + s * 70 * 0.7], [200, ny - s * 18], [214, ny - s * 18], [206, o + s * 70 * 0.7]], '#3A4250');
    const g = bg.createRadialGradient(346, ny, 0, 346, ny, 40);
    g.addColorStop(0, 'rgba(255,245,210,.95)');
    g.addColorStop(0.35, 'rgba(255,150,50,.85)');
    g.addColorStop(1, 'rgba(255,90,20,0)');
    bg.fillStyle = g;
    bg.beginPath();
    bg.ellipse(346, ny, 40, 30, 0, 0, Math.PI * 2);
    bg.fill();
  }
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, pi = pick(P, i), pj = pick(P, j);
    const a = (pi[2] + pj[2] + (j === 0 ? Math.PI * 2 : 0)) / 2, k = Math.max(0, -Math.cos(a) * 0.45 - Math.sin(a) * 0.85);
    poly([pi, pj, pick(I, j), pick(I, i)], css(mix(D, L, 0.12 + k * 0.8)));
  }
  poly(I, '#4A5466');
  const top = (x: number): number => ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) * (1 + (egg * x) / rx);
  for (let i = -4; i <= 4; i++) {
    const x = i * 56;
    bg.strokeStyle = 'rgba(16,20,28,.55)';
    bg.lineWidth = 2;
    bg.beginPath();
    bg.moveTo(x, -top(x) * 0.66);
    bg.lineTo(x + 6, top(x) * 0.4);
    bg.stroke();
  }
  poly([[-160, -top(-160) * 0.62], [220, -top(220) * 0.74], [220, -top(220) * 0.68], [-160, -top(-160) * 0.55]], '#FFC21F');
  poly([[-160, -top(-160) * 0.47], [220, -top(220) * 0.6], [220, -top(220) * 0.56], [-160, -top(-160) * 0.42]], '#FF4FA8');
  for (let k = 0; k < 4; k++) {
    const x = 40 + k * 18;
    bg.strokeStyle = '#8A94A4';
    bg.lineWidth = 1.5;
    bg.beginPath();
    bg.moveTo(x, -top(x) * 0.8);
    bg.lineTo(x + 6, -top(x) * 0.8 - 34 - k * 6);
    bg.stroke();
  }
  const sc = bg.createLinearGradient(-rx, 0, -rx * 0.2, 0);
  sc.addColorStop(0, 'rgba(20,10,6,.85)');
  sc.addColorStop(1, 'rgba(20,10,6,0)');
  bg.fillStyle = sc;
  bg.beginPath();
  P.forEach(([x, y], i) => (i ? bg.lineTo(x, y) : bg.moveTo(x, y)));
  bg.closePath();
  bg.fill();
  bg.restore();
  glowDisc(-60, 0, 90, 'rgba(255,140,60,A)', 0.4);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + t * 0.4, r = 80 + Math.sin(t * 2 + i) * 8;
    bg.fillStyle = 'rgba(220,255,250,.6)';
    bg.beginPath();
    bg.ellipse(-50 + Math.cos(a) * r, 2 + Math.sin(a) * 6, 14, 4, 0, 0, Math.PI * 2);
    bg.fill();
  }
  plume(-50, -6, t * 1.4, '#D8E4E8', 9, 1.6, 0.9);
  plume(-20, -40, t, '#2A2C34', 7, 1.4, 1.1, 0.3);
  const wg = bg.createLinearGradient(0, 2, 0, 60);
  wg.addColorStop(0, 'rgba(6,40,52,.88)');
  wg.addColorStop(1, 'rgba(2,14,22,.96)');
  bg.fillStyle = wg;
  bg.fillRect(-560, 3, 1120, 60);
}

/** A small boat bobbing at x, with a light on its mast. */
function boat(t: number, x0: number, hull: string, side: string, stripe: string, glow: boolean): void {
  const px = x0 + Math.sin(t * 0.6) * 6, py = -4 + Math.sin(t * 1.3) * 3;
  poly([[px - 26, py], [px - 20, py - 30], [px + 20, py - 30], [px + 26, py]], hull);
  poly([[px + 20, py - 30], [px + 26, py], [px + 34, py - 6], [px + 28, py - 34]], side);
  bg.fillStyle = stripe;
  bg.fillRect(px - 24, py - 12, 48, 5);
  bg.fillStyle = Math.sin(t * 5) > 0 ? '#FFE060' : '#5A4A10';
  bg.fillRect(px - 3, py - 40, 6, 6);
  if (glow) glowDisc(px, py - 37, 20, 'rgba(255,230,100,A)', Math.sin(t * 5) > 0 ? 0.6 : 0);
}

function reef(t: number): void {
  const cols = ['#B45CFF', '#3AE8D8', '#FF86C4'];
  const glows = ['rgba(180,92,255,A)', 'rgba(58,232,216,A)', 'rgba(255,134,196,A)'];
  for (let i = 0; i < 9; i++) {
    const x = -320 + i * 80, h = 40 + ((i * 37) % 60), c = pick(cols, i);
    reflect(() => {
      poly([[x - 16, 6], [x - 6, -h], [x, -h - 10], [x + 6, -h + 4], [x + 18, 6]], dk(c, 0.45));
      poly([[x - 6, -h], [x, -h - 10], [x + 2, 6], [x - 16, 6]], dk(c, 0.2));
      for (const k of [-1, 1]) poly([[x + k * 6, -h * 0.5], [x + k * 22, -h * 0.8], [x + k * 24, -h * 0.8 + 6], [x + k * 8, -h * 0.4]], dk(c, 0.3));
    }, 0.3);
    glowDisc(x, -h, 26, pick(glows, i), 0.35 + Math.sin(t * 1.7 + i) * 0.12);
  }
  boat(t, 120, '#C8CCD2', '#7A828C', '#FFC21F', true);
}

function seastack(t: number): void {
  reflect(() => {
    rock(-40, 6, 150, 280, 3, '#6A6474', '#24202C', 14);
    rock(70, 6, 90, 140, 5, '#5E5868', '#201C28', 10);
  }, 0.22);
  for (let i = 0; i < 7; i++) {
    const x = -90 + i * 16, y = -250 + Math.abs(i - 3) * 14, h = 26 + (i % 3) * 12;
    poly([[x - 3, y], [x + Math.sin(i) * 6, y - h], [x + 3, y]], i % 2 ? '#3AE8D8' : '#B45CFF');
  }
  glowDisc(-40, -270, 70, 'rgba(58,232,216,A)', 0.28 + Math.sin(t * 1.5) * 0.08);
  for (let i = 0; i < 5; i++) {
    bg.strokeStyle = 'rgba(90,230,200,.6)';
    bg.lineWidth = 2;
    bg.beginPath();
    bg.moveTo(-100 + i * 26, -200 + i * 10);
    bg.quadraticCurveTo(-96 + i * 26, -150, -104 + i * 26, -110 + i * 8);
    bg.stroke();
  }
}

function habitat(t: number): void {
  reflect(() => {
    for (const x of [-200, -100, 0, 100, 200]) poly([[x - 4, 6], [x - 4, -40], [x + 4, -40], [x + 4, 6]], '#4A5A64');
    box(-230, 460, 10, 20, '#8A9AA4', -40);
    for (const [x, w] of [[-220, 120], [-60, 110], [90, 120]] as const) {
      cyl(x, w, 34, '#D8DEE2', -50, 'flat');
      bg.fillStyle = '#FFE9B0';
      for (let k = 0; k < 4; k++) bg.fillRect(x + 12 + k * 26, -72, 8, 6);
    }
    cyl(-20, 30, 80, '#C8D0D6', -84, 'flat');
    poly([[-6, -164], [-4, -220], [-2, -164]], '#8A949C');
    bg.fillStyle = 'rgba(120,230,255,.35)';
    bg.beginPath();
    bg.arc(160, -84, 40, Math.PI, 0);
    bg.fill();
    bg.strokeStyle = 'rgba(220,255,255,.8)';
    bg.lineWidth = 2;
    bg.stroke();
  }, 0.25);
  bg.fillStyle = Math.sin(t * 4) > 0.5 ? '#FF3A3A' : '#4A1010';
  bg.fillRect(-7, -226, 6, 6);
  boat(t, 300, '#E8ECF0', '#9AA2AA', '#E2701E', false);
}

function arches(): void {
  reflect(() => {
    archBand(-160, 6, 220, 190, 34, 11, '#6A6474', '#24202C', true);
    archBand(170, 6, 120, 120, 26, 17, '#625C6C', '#221E2A', true);
  }, 0.22);
  poly([[-240, -186], [-80, -194], [-90, -182], [-230, -176]], '#3E8A6A');
}

export const OCEAN: readonly District[] = [starship, reef, seastack, habitat, arches];
