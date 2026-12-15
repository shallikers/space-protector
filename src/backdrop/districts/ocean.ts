/** Alien Ocean: a starship plunging into the sea, a glowing reef, sea stacks, a habitat and sea arches. */
import { archBand, bg, box, css, cyl, dk, glowDisc, hex, mix, pick, plume, poly, reflect, rock } from '../pen';
import type { District } from './district';

function starship(t: number): void {
  bg.save();
  bg.scale(1.25, 1.25);
  bg.translate(20, -96);
  bg.rotate(-0.3);
  // an egg-shaped hull, as long as before but much fatter: blunt at the engine end, narrowing to the nose in the sea
  const rx = 300, ry = 110, egg = 0.28, N = 28, L = hex('#8A96A8'), D = hex('#161A22');
  const top = (x: number): number => ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) * (1 + (egg * x) / rx);
  const P = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    return [Math.cos(a) * rx, Math.sin(a) * ry * (1 + egg * Math.cos(a)), a] as const;
  });
  // the ship has rolled on its long axis: a mark at angle `th` round the hull (0 is the top) is seen at th + ROLL
  const ROLL = 0.55;
  const at = (x: number, th: number): number => -top(x) * Math.cos(th + ROLL);
  /** A band painted on the hull between two angles, from x0 to x1, following its curve. */
  const band = (x0: number, x1: number, th0: number, th1: number, col: string | CanvasGradient): void => {
    const xs = Array.from({ length: 25 }, (_, i) => x0 + ((x1 - x0) * i) / 24);
    poly([...xs.map((x) => [x, at(x, th0)]), ...xs.reverse().map((x) => [x, at(x, th1)])], col);
  };
  // the thrusters: round, wide, and set deep into the back of the hull, so only their rear ends show
  const tr = 34, tz = 0.56 * ry;
  const thr = (ny: number, lit: boolean): void => {
    poly([[230, ny], [282, ny - Math.sign(ny) * 62], [306, ny - Math.sign(ny) * 62], [280, ny]], lit ? '#5A6478' : '#2A303C');
    const g = bg.createLinearGradient(0, ny - tr, 0, ny + tr);
    g.addColorStop(0, lit ? '#8A96A8' : '#4A5466');
    g.addColorStop(0.45, lit ? '#5A6478' : '#2E3542');
    g.addColorStop(1, '#161A22');
    bg.fillStyle = g;
    bg.beginPath();
    bg.moveTo(200, ny - tr);
    bg.lineTo(326, ny - tr);
    bg.lineTo(344, ny - tr - 5);
    bg.lineTo(344, ny + tr + 5);
    bg.lineTo(326, ny + tr);
    bg.lineTo(200, ny + tr);
    bg.arc(200, ny, tr, Math.PI / 2, Math.PI * 1.5);
    bg.fill();
    bg.fillStyle = '#10131A';
    bg.beginPath();
    bg.ellipse(344, ny, 9, tr + 5, 0, 0, Math.PI * 2);
    bg.fill();
    bg.strokeStyle = 'rgba(16,20,28,.6)';
    bg.lineWidth = 2;
    for (const x of [300, 318]) {
      bg.beginPath();
      bg.moveTo(x, ny - tr);
      bg.lineTo(x, ny + tr);
      bg.stroke();
    }
  };
  const ty = tz * Math.cos(ROLL);
  thr(ty, false);
  thr(-ty, true);
  // the hull in low-poly facets, lit from the upper left
  const XS = 14, AS = 7;
  const fx = (i: number): number => -rx + (2 * rx * i) / XS;
  for (let i = 0; i < XS; i++) {
    for (let j = 0; j < AS; j++) {
      const a0 = (Math.PI * j) / AS, a1 = (Math.PI * (j + 1)) / AS, am = (a0 + a1) / 2, x0 = fx(i), x1 = fx(i + 1);
      const k = Math.max(0, Math.cos(am) * 0.75 + Math.sin(am) * 0.3 - ((x0 + x1) / 2 / rx) * 0.25);
      poly([[x0, -top(x0) * Math.cos(a0)], [x1, -top(x1) * Math.cos(a0)], [x1, -top(x1) * Math.cos(a1)], [x0, -top(x0) * Math.cos(a1)]], css(mix(D, L, 0.1 + k * 0.75)));
    }
  }
  // a deck panel, and the yellow and pink stripes, all painted on the hull and running its full length
  band(-250, 285, -0.25, 0.25, 'rgba(74,84,102,.75)');
  band(-112, 296, 0.42, 0.5, '#FFC21F');
  band(-112, 296, 0.56, 0.62, '#FF4FA8');
  // the seams between the hull plates: rings round the hull and lines along it, lying on its surface
  bg.strokeStyle = 'rgba(16,20,28,.5)';
  bg.lineWidth = 1.6;
  for (let i = 2; i < XS - 1; i += 2) {
    const x = fx(i);
    bg.beginPath();
    for (let j = 0; j <= 12; j++) {
      const a = (Math.PI * j) / 12, y = -top(x) * Math.cos(a), xx = x - Math.sin(a) * 6;
      if (j) bg.lineTo(xx, y);
      else bg.moveTo(xx, y);
    }
    bg.stroke();
  }
  for (const th of [-0.35, 0.95, 1.55]) {
    bg.beginPath();
    for (let i = 0; i <= 30; i++) {
      const x = -rx + (2 * rx * i) / 30, y = at(x, th);
      if (i) bg.lineTo(x, y);
      else bg.moveTo(x, y);
    }
    bg.stroke();
  }
  // a big window on the front, curving with the hull
  const wx0 = -250, wx1 = -118;
  const glass = bg.createLinearGradient(wx0, -50, wx1, 30);
  glass.addColorStop(0, '#0C3A4A');
  glass.addColorStop(0.5, '#062230');
  glass.addColorStop(1, '#020A12');
  band(wx0 - 6, wx1 + 6, -0.3, 0.98, '#2A303C');
  band(wx0, wx1, -0.22, 0.9, glass);
  band(wx0 + 14, wx0 + 70, -0.12, 0.04, 'rgba(180,240,255,.35)');
  bg.strokeStyle = '#2A303C';
  bg.lineWidth = 3;
  for (const x of [-206, -162]) {
    bg.beginPath();
    bg.moveTo(x, at(x, -0.22));
    bg.lineTo(x, at(x, 0.9));
    bg.stroke();
  }
  glowDisc(-184, at(-184, 0.4), 34, 'rgba(90,220,255,A)', 0.25);
  // aerials standing up from the top of the hull
  for (let k = 0; k < 4; k++) {
    const x = 40 + k * 18, y = at(x, -ROLL + 0.12);
    bg.strokeStyle = '#8A94A4';
    bg.lineWidth = 1.5;
    bg.beginPath();
    bg.moveTo(x, y);
    bg.lineTo(x + 6, y - 34 - k * 6);
    bg.stroke();
  }
  // the engine glows, over the hull
  for (const ny of [ty, -ty]) {
    const g = bg.createRadialGradient(350, ny, 0, 350, ny, 54);
    g.addColorStop(0, 'rgba(255,245,210,.95)');
    g.addColorStop(0.35, 'rgba(255,150,50,.85)');
    g.addColorStop(1, 'rgba(255,90,20,0)');
    bg.fillStyle = g;
    bg.beginPath();
    bg.ellipse(350, ny, 50, tr + 8, 0, 0, Math.PI * 2);
    bg.fill();
  }
  const sc = bg.createLinearGradient(-rx, 0, -rx * 0.75, 0);
  sc.addColorStop(0, 'rgba(20,10,6,.85)');
  sc.addColorStop(1, 'rgba(20,10,6,0)');
  bg.fillStyle = sc;
  bg.beginPath();
  P.forEach(([x, y], i) => (i ? bg.lineTo(x, y) : bg.moveTo(x, y)));
  bg.closePath();
  bg.fill();
  bg.restore();
  glowDisc(-150, 0, 120, 'rgba(255,140,60,A)', 0.4);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + t * 0.4, r = 150 + Math.sin(t * 2 + i) * 10;
    bg.fillStyle = 'rgba(220,255,250,.6)';
    bg.beginPath();
    bg.ellipse(-150 + Math.cos(a) * r, 2 + Math.sin(a) * 6, 14, 4, 0, 0, Math.PI * 2);
    bg.fill();
  }
  plume(-370, -6, t * 1.4, '#D8E4E8', 9, 1.6, 0.9);
  plume(-20, -40, t, '#2A2C34', 7, 1.4, 1.1, 0.3);
  const wg = bg.createLinearGradient(0, 2, 0, 60);
  wg.addColorStop(0, 'rgba(6,40,52,.88)');
  wg.addColorStop(1, 'rgba(2,14,22,.96)');
  bg.fillStyle = wg;
  bg.fillRect(-460, 3, 920, 60);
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
