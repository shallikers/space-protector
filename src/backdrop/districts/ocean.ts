/** Alien Ocean: a starship plunging into the sea, a glowing reef, sea stacks, a habitat and sea arches. */
import { archBand, bg, box, css, cyl, dk, glowDisc, hex, mix, pick, plume, poly, reflect, rock } from '../pen';
import type { District } from './district';

/** How the starship lies: its tilt, how high its centre sits, and the line where the sea cuts it. */
const SHIP = { tilt: -0.3, lift: -92, sea: -70, hullTurn: 0 };

function starship(t: number): void {
  bg.save();
  bg.scale(1.25, 1.25);
  bg.translate(20, SHIP.lift);
  bg.rotate(SHIP.tilt);
  // an egg-shaped hull, as long as before but much fatter: blunt at the engine end, narrowing to the nose in the sea
  const rx = 300, ry = 110, egg = 0.28, N = 28, L = hex('#8A96A8'), D = hex('#161A22');
  const top = (x: number): number => ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) * (1 + (egg * x) / rx);
  const P = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    return [Math.cos(a) * rx, Math.sin(a) * ry * (1 + egg * Math.cos(a)), a] as const;
  });
  // the ship has rolled on its long axis: a mark at angle `th` round the hull (0 is the top) is seen at th + ROLL
  const ROLL = 0.55;
  // the back of the hull flares out into a cone skirt, from X0 to its flat end at X1
  const X0 = 228, X1 = 318, R0 = top(X0), RE = 116;
  const rad = (x: number): number => (x <= X0 ? top(x) : R0 + ((RE - R0) * (x - X0)) / (X1 - X0));
  const at = (x: number, th: number): number => -rad(x) * Math.cos(th + ROLL);
  /** A band painted on the hull between two angles, from x0 to x1, following its curve. */
  const band = (x0: number, x1: number, th0: number, th1: number, col: string | CanvasGradient): void => {
    const xs = Array.from({ length: 25 }, (_, i) => x0 + ((x1 - x0) * i) / 24);
    poly([...xs.map((x) => [x, at(x, th0)]), ...xs.reverse().map((x) => [x, at(x, th1)])], col);
  };
  // the hull is turned a little on its own, about the joint, so it points along the line the thrusters push
  bg.save();
  bg.translate(X0, 0);
  bg.rotate(SHIP.hullTurn);
  bg.translate(-X0, 0);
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
  band(-250, X0, -0.25, 0.25, 'rgba(74,84,102,.75)');
  band(-112, X0, 0.42, 0.5, '#FFC21F');
  band(-112, X0, 0.56, 0.62, '#FF4FA8');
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
      const x = -rx + ((X0 + rx) * i) / 30, y = at(x, th);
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
    const x = 40 + k * 18, y = at(x, -0.43);
    bg.strokeStyle = '#8A94A4';
    bg.lineWidth = 1.5;
    bg.beginPath();
    bg.moveTo(x, y);
    bg.lineTo(x + 6, y - 34 - k * 6);
    bg.stroke();
  }
  // a row of windows along the hull, some lit and some dark
  for (let i = 0; i < 12; i++) {
    const x = -80 + i * 28, y = at(x, 0.82), f = top(x) / ry;
    bg.fillStyle = '#2A303C';
    bg.beginPath();
    bg.ellipse(x, y, 7.5, 6.5 * f, 0, 0, Math.PI * 2);
    bg.fill();
    bg.fillStyle = [1, 4, 5, 9].includes(i) ? '#0A1016' : 'rgba(150,235,255,.85)';
    bg.beginPath();
    bg.ellipse(x, y, 5, 4.5 * f, 0, 0, Math.PI * 2);
    bg.fill();
  }
  // a big jagged hole torn in the hull, with bent plates round it, broken ribs and a fire inside
  // the edge of the hole: a lumpy outline with many small uneven teeth, so it reads as torn metal
  const hx = 40, hth = 1.0, hw = 60, hh = 0.4, TEETH = 34;
  const jag = (k: number, wob = 0): number[][] =>
    Array.from({ length: TEETH }, (_, i) => {
      const a = (i / TEETH) * Math.PI * 2;
      const lump = 1 + 0.2 * Math.sin(a * 2 + 0.6) + 0.12 * Math.cos(a * 3 + 1.9);
      const tooth = (i % 2 ? -0.1 : 0.06) * (1 + Math.sin(i * 4.1)) + (i % 7 === 3 ? 0.22 : 0);
      const rr = (lump + tooth) * k + Math.sin(i * 7.3) * wob, x = hx + Math.cos(a) * hw * rr;
      return [x, at(x, hth + Math.sin(a) * hh * rr)];
    });
  const sx = hx, sy = at(hx, hth), soot = bg.createRadialGradient(sx, sy, 20, sx, sy, 110);
  soot.addColorStop(0, 'rgba(10,6,4,.8)');
  soot.addColorStop(1, 'rgba(10,6,4,0)');
  bg.save();
  bg.beginPath();
  P.forEach(([x, y], i) => (i ? bg.lineTo(x, y) : bg.moveTo(x, y)));
  bg.clip();
  bg.fillStyle = soot;
  bg.fillRect(sx - 120, sy - 120, 240, 240);
  bg.restore();
  // bent plates peeling back round the edge, then the cut edge of the hull's skin
  poly(jag(1.16, 0.08), '#5A6474');
  poly(jag(1.08, 0.05), '#8E98A8');
  poly(jag(1.03), '#3A4250');
  const hole = jag(1);
  poly(hole, '#06070B');
  poly(jag(0.82, 0.08), '#14161C');
  bg.save();
  bg.beginPath();
  hole.forEach(([x = 0, y = 0], i) => (i ? bg.lineTo(x, y) : bg.moveTo(x, y)));
  bg.clip();
  const fire = bg.createRadialGradient(hx + 8, at(hx, hth + 0.15), 0, hx + 8, at(hx, hth + 0.15), 50);
  fire.addColorStop(0, `rgba(255,170,60,${0.75 + Math.sin(t * 9) * 0.15})`);
  fire.addColorStop(0.5, 'rgba(200,60,20,.45)');
  fire.addColorStop(1, 'rgba(60,10,0,0)');
  bg.fillStyle = fire;
  bg.fillRect(hx - 90, -200, 180, 400);
  bg.strokeStyle = '#2A2E38';
  bg.lineWidth = 4;
  for (const dx of [-30, 0, 30]) {
    bg.beginPath();
    for (let j = 0; j <= 8; j++) {
      const th = hth - 0.6 + (1.2 * j) / 8, x = hx + dx - Math.sin(th + ROLL) * 4;
      if (j) bg.lineTo(x, at(x, th) + 6);
      else bg.moveTo(x, at(x, th) + 6);
    }
    bg.stroke();
  }
  bg.restore();
  const sc = bg.createLinearGradient(-rx, 0, -rx * 0.75, 0);
  sc.addColorStop(0, 'rgba(20,10,6,.85)');
  sc.addColorStop(1, 'rgba(20,10,6,0)');
  bg.fillStyle = sc;
  bg.beginPath();
  P.forEach(([x, y], i) => (i ? bg.lineTo(x, y) : bg.moveTo(x, y)));
  bg.closePath();
  bg.fill();
  bg.restore();
  // the cone skirt, in facets lit the same way as the hull
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < AS; j++) {
      const a0 = (Math.PI * j) / AS, a1 = (Math.PI * (j + 1)) / AS, am = (a0 + a1) / 2;
      const x0 = X0 + ((X1 - X0) * i) / 3, x1 = X0 + ((X1 - X0) * (i + 1)) / 3;
      const k = Math.max(0, Math.cos(am) * 0.75 + Math.sin(am) * 0.3 - 0.2);
      poly([[x0, -rad(x0) * Math.cos(a0)], [x1, -rad(x1) * Math.cos(a0)], [x1, -rad(x1) * Math.cos(a1)], [x0, -rad(x0) * Math.cos(a1)]], css(mix(D, L, 0.1 + k * 0.75)));
    }
  }
  // the stripes, the deck panel and the seams carry on along the skirt to its rim
  band(X0, X1 - 4, -0.25, 0.25, 'rgba(74,84,102,.75)');
  band(X0, X1, 0.42, 0.5, '#FFC21F');
  band(X0, X1, 0.56, 0.62, '#FF4FA8');
  bg.strokeStyle = 'rgba(16,20,28,.5)';
  bg.lineWidth = 1.6;
  for (const th of [-0.35, 0.95, 1.55]) {
    bg.beginPath();
    bg.moveTo(X0, at(X0, th));
    bg.lineTo(X1, at(X1, th));
    bg.stroke();
  }
  // the joint where the hull meets the skirt
  bg.strokeStyle = 'rgba(16,20,28,.7)';
  bg.lineWidth = 3;
  bg.beginPath();
  bg.moveTo(X0, -R0);
  bg.lineTo(X0, R0);
  bg.stroke();
  // the flat end of the skirt, seen a little from behind, with a ring of thrusters set into it
  const FACE = 0.3, face = (rho: number, phi: number): [number, number] => [X1 - Math.sin(phi + ROLL) * rho * FACE, -rho * Math.cos(phi + ROLL)];
  bg.fillStyle = '#8A96A8';
  bg.beginPath();
  bg.ellipse(X1, 0, RE * FACE, RE, 0, 0, Math.PI * 2);
  bg.fill();
  bg.fillStyle = '#1C212C';
  bg.beginPath();
  bg.ellipse(X1, 0, RE * FACE * 0.9, RE * 0.9, 0, 0, Math.PI * 2);
  bg.fill();
  const RING = 8, rho = RE * 0.6, nr = 19;
  const NOZ = Array.from({ length: RING }, (_, i) => face(rho, (i / RING) * Math.PI * 2));
  glowDisc(X1 + 20, 0, RE * 1.3, 'rgba(255,120,40,A)', 0.22);
  for (const [nx, ny] of NOZ) {
    bg.fillStyle = '#5A6478';
    bg.beginPath();
    bg.ellipse(nx, ny, nr * FACE * 1.15, nr * 1.15, 0, 0, Math.PI * 2);
    bg.fill();
    bg.fillStyle = '#07080C';
    bg.beginPath();
    bg.ellipse(nx, ny, nr * FACE, nr, 0, 0, Math.PI * 2);
    bg.fill();
  }
  for (const [nx, ny] of NOZ) {
    const g = bg.createRadialGradient(nx + 3, ny, 0, nx + 3, ny, nr * 0.95);
    g.addColorStop(0, 'rgba(255,245,210,.95)');
    g.addColorStop(0.45, 'rgba(255,150,50,.75)');
    g.addColorStop(1, 'rgba(255,90,20,0)');
    bg.fillStyle = g;
    bg.beginPath();
    bg.ellipse(nx + 3, ny, nr * 0.75, nr * 0.95, 0, 0, Math.PI * 2);
    bg.fill();
  }
  bg.restore();
  // the near sea, drawn again over the bottom of the hull so the ship sits in the water, fading out at the sides
  const W = SHIP.sea, far = hex('#124654'), deep = hex('#020E16'), light = hex('#1E6E7A'), rows = 5;
  const ry0 = (r: number): number => W + (64 - W) * Math.pow(r / rows, 1.3);
  for (let r = 0; r < rows; r++) {
    const y0 = ry0(r), y1 = ry0(r + 1), step = 60 + r * 22, amp = 5 + r * 3, base = mix(far, deep, 0.45 + r * 0.12);
    const wv = (x: number, ph: number): number => Math.sin(x * 0.021 + t * 0.95 + r * 1.7 + ph) * amp + Math.sin(x * 0.053 - t * 1.4 + r) * amp * 0.5;
    for (let x = -560; x < 560; x += step) {
      const a = [x, y0 + wv(x, 0)], b = [x + step, y0 + wv(x + step, 0)];
      const c = [x + step * 1.5, y1 + wv(x + step * 1.5, 2)], d = [x + step * 0.5, y1 + wv(x + step * 0.5, 2)];
      const s1 = ((b[1] ?? 0) - (a[1] ?? 0)) / step, s2 = ((c[1] ?? 0) - (d[1] ?? 0)) / step;
      bg.globalAlpha = Math.max(0, Math.min(1, (520 - Math.abs(x + step / 2)) / 160));
      poly([a, b, d], css(mix(base, light, Math.max(0, Math.min(1, 0.35 - s1 * 3.2)))));
      poly([b, c, d], css(mix(base, light, Math.max(0, Math.min(1, 0.2 - s2 * 3.2)))));
      if (Math.sin(x * 0.37 + r * 2.1 + t * 0.8) > 0.4) {
        bg.strokeStyle = `rgba(110,255,235,${0.25 + r * 0.05})`;
        bg.lineWidth = 2;
        bg.beginPath();
        bg.moveTo(a[0] ?? 0, a[1] ?? 0);
        bg.lineTo(b[0] ?? 0, b[1] ?? 0);
        bg.stroke();
      }
    }
  }
  bg.globalAlpha = 1;
  // the glow of the wreck on the water, the foam where the hull meets it, and the steam and smoke
  glowDisc(-120, W, 150, 'rgba(255,140,60,A)', 0.35);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + t * 0.4, r = 230 + Math.sin(t * 2 + i) * 12;
    bg.fillStyle = 'rgba(220,255,250,.6)';
    bg.beginPath();
    bg.ellipse(-60 + Math.cos(a) * r, W + 2 + Math.sin(a) * 8, 16, 4, 0, 0, Math.PI * 2);
    bg.fill();
  }
  plume(-380, W - 6, t * 1.4, '#D8E4E8', 9, 1.6, 0.9);
  {
    // the smoke rises from the hole: its place in the district, through the ship's scale, lift and tilt
    const y0 = at(hx, hth), ht = SHIP.hullTurn;
    const hxx = X0 + (hx - X0) * Math.cos(ht) - y0 * Math.sin(ht), hy = (hx - X0) * Math.sin(ht) + y0 * Math.cos(ht);
    const c = Math.cos(SHIP.tilt), sn = Math.sin(SHIP.tilt);
    plume(1.25 * (20 + hxx * c - hy * sn), 1.25 * (SHIP.lift + hxx * sn + hy * c), t, '#2A2C34', 8, 1.4, 1.1, 0.4);
  }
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
