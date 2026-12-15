/** Alien Ocean: a starship plunging into the sea, a glowing reef, sea stacks, a habitat and sea arches. */
import { archBand, bg, box, css, cyl, dk, glowDisc, hex, mix, pick, plume, poly, reflect, rock } from '../pen';
import type { District } from './district';

/** How the starship lies: its tilt, how high its centre sits, and the line where the sea cuts it. */
/**
 * How the starship lies: its tilt on screen, how high its centre sits, the line where the sea cuts it,
 * how far it has rolled on its long axis, and how far its nose is turned away from us into the screen.
 */
const SHIP = { tilt: -0.3, lift: -92, sea: -70, roll: 0.55, yaw: 0.45 };

function starship(t: number): void {
  bg.save();
  bg.scale(1.25, 1.25);
  bg.translate(20, SHIP.lift);
  bg.rotate(SHIP.tilt);
  // The ship is a real 3D shape, drawn in panels. A point on its skin is found by how far along it is (x)
  // and its angle round the hull (th, 0 is the top). The ship is rolled, then turned so the nose goes away
  // from us and the engines come towards us, then flattened onto the screen with a little perspective.
  const rx = 300, ry = 110, egg = 0.28, L = hex('#8A96A8'), D = hex('#161A22');
  const top = (x: number): number => ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) * (1 + (egg * x) / rx);
  // the back of the egg flares out into a cone skirt, from X0 to its flat end at X1
  const X0 = 228, X1 = 318, R0 = top(X0), RE = 116;
  const rad = (x: number): number => (x <= X0 ? top(x) : R0 + ((RE - R0) * (x - X0)) / (X1 - X0));
  const ROLL = SHIP.roll, cy = Math.cos(SHIP.yaw), sy = Math.sin(SHIP.yaw), F = 1600;
  type V3 = [number, number, number];
  /** A point in the ship's own frame (x along it, y down, z towards us before the turn), turned to face its way. */
  const turn = (x: number, y: number, z: number): V3 => [x * cy - z * sy, y, x * sy + z * cy];
  /** A point at radius r and angle th round the ship's axis at x. */
  const p3 = (x: number, r: number, th: number): V3 => turn(x, -r * Math.cos(th + ROLL), r * Math.sin(th + ROLL));
  const flat = ([X, Y, Z]: V3): [number, number] => [(X * F) / (F - Z), (Y * F) / (F - Z)];
  /** The screen point of a mark on the skin, or `dr` above it. */
  const at = (x: number, th: number, dr = 0): [number, number] => flat(p3(x, rad(x) + dr, th));
  /** The skin's outward direction at a point, turned the same way: its z says whether we can see it. */
  const normal = (x: number, th: number): V3 => {
    const slope = (rad(x + 1) - rad(x - 1)) / 2, a = th + ROLL;
    const [nx, ny, nz] = turn(-slope, -Math.cos(a), Math.sin(a));
    const n = Math.hypot(nx, ny, nz);
    return [nx / n, ny / n, nz / n];
  };
  const seen = (x: number, th: number): boolean => normal(x, th)[2] > 0;
  /** A band painted on the skin between two angles, from x0 to x1, following its curve. */
  const band = (x0: number, x1: number, th0: number, th1: number, col: string | CanvasGradient): void => {
    const xs = Array.from({ length: 25 }, (_, i) => x0 + ((x1 - x0) * i) / 24);
    poly([...xs.map((x) => at(x, th0)), ...xs.reverse().map((x) => at(x, th1))], col);
  };
  /** A line along the skin, drawn only where it faces us. */
  const skinLine = (pts: readonly (readonly [number, number])[]): void => {
    for (let i = 1; i < pts.length; i++) {
      const [x0 = 0, th0 = 0] = pts[i - 1] ?? [], [x1 = 0, th1 = 0] = pts[i] ?? [];
      if (!seen((x0 + x1) / 2, (th0 + th1) / 2)) continue;
      const a = at(x0, th0), b = at(x1, th1);
      bg.beginPath();
      bg.moveTo(a[0], a[1]);
      bg.lineTo(b[0], b[1]);
      bg.stroke();
    }
  };

  // the skin in low-poly panels, the far ones first, lit from the upper left and front; the nose is scorched
  const XS = [...Array.from({ length: 15 }, (_, i) => -rx + ((X0 + rx) * i) / 14), X0 + 30, X0 + 60, X1];
  const AS = 16, sun = (() => {
    const v: V3 = [-0.45, -0.75, 0.5], n = Math.hypot(...v);
    return v.map((c) => c / n);
  })();
  const panels: { pts: [number, number][]; z: number; col: string }[] = [];
  for (let i = 0; i < XS.length - 1; i++) {
    for (let j = 0; j < AS; j++) {
      const x0 = XS[i] ?? 0, x1 = XS[i + 1] ?? 0, a0 = (Math.PI * 2 * j) / AS, a1 = (Math.PI * 2 * (j + 1)) / AS;
      const xm = (x0 + x1) / 2, am = (a0 + a1) / 2, n = normal(xm, am);
      if (n[2] <= 0) continue;
      const k = Math.max(0, n[0] * (sun[0] ?? 0) + n[1] * (sun[1] ?? 0) + n[2] * (sun[2] ?? 0));
      let c = mix(D, L, 0.1 + k * 0.85);
      if (xm < -220) c = mix(c, [20, 10, 6], Math.min(0.85, (-220 - xm) / 80));
      panels.push({ pts: [at(x0, a0), at(x1, a0), at(x1, a1), at(x0, a1)], z: p3(xm, rad(xm), am)[2], col: css(c) });
    }
  }
  panels.sort((p, q) => p.z - q.z).forEach((pn) => poly(pn.pts, pn.col));

  // a deck panel, and the yellow and pink stripes, running the full length to the rim of the skirt
  band(-250, X1 - 4, -0.25, 0.25, 'rgba(74,84,102,.75)');
  band(-112, X1, 0.42, 0.5, '#FFC21F');
  band(-112, X1, 0.56, 0.62, '#FF4FA8');
  // the seams between the plates: rings round the hull and lines along it, and a heavier one at the skirt
  bg.strokeStyle = 'rgba(16,20,28,.5)';
  bg.lineWidth = 1.6;
  const RINGS = 32;
  for (let i = 2; i < 14; i += 2) {
    const x = -rx + ((X0 + rx) * i) / 14;
    skinLine(Array.from({ length: RINGS + 1 }, (_, j) => [x, (Math.PI * 2 * j) / RINGS] as const));
  }
  for (const th of [-0.35, 0.95, 1.55]) skinLine(Array.from({ length: 31 }, (_, i) => [-rx + 6 + ((X1 - 6 + rx) * i) / 30, th] as const));
  bg.strokeStyle = 'rgba(16,20,28,.75)';
  bg.lineWidth = 3;
  skinLine(Array.from({ length: RINGS + 1 }, (_, j) => [X0, (Math.PI * 2 * j) / RINGS] as const));

  // a big window on the front, curving with the hull
  const wx0 = -250, wx1 = -118, g0 = at(wx0, -0.22), g1 = at(wx1, 0.9);
  const glass = bg.createLinearGradient(g0[0], g0[1], g1[0], g1[1]);
  glass.addColorStop(0, '#0C3A4A');
  glass.addColorStop(0.5, '#062230');
  glass.addColorStop(1, '#020A12');
  band(wx0 - 6, wx1 + 6, -0.3, 0.98, '#2A303C');
  band(wx0, wx1, -0.22, 0.9, glass);
  band(wx0 + 14, wx0 + 70, -0.12, 0.04, 'rgba(180,240,255,.35)');
  bg.strokeStyle = '#2A303C';
  bg.lineWidth = 3;
  for (const x of [-206, -162]) {
    const a = at(x, -0.22), b = at(x, 0.9);
    bg.beginPath();
    bg.moveTo(a[0], a[1]);
    bg.lineTo(b[0], b[1]);
    bg.stroke();
  }
  const wg = at(-184, 0.4);
  glowDisc(wg[0], wg[1], 34, 'rgba(90,220,255,A)', 0.25);
  // aerials standing up from the top of the hull
  bg.strokeStyle = '#8A94A4';
  bg.lineWidth = 1.5;
  for (let k = 0; k < 4; k++) {
    const x = 40 + k * 18, a = at(x, -0.43), b = at(x + 6, -0.43, 34 + k * 6);
    bg.beginPath();
    bg.moveTo(a[0], a[1]);
    bg.lineTo(b[0], b[1]);
    bg.stroke();
  }
  // a row of windows along the hull, some lit and some dark
  for (let i = 0; i < 12; i++) {
    const x = -80 + i * 28, [wx, wy] = at(x, 0.82), f = top(x) / ry;
    bg.fillStyle = '#2A303C';
    bg.beginPath();
    bg.ellipse(wx, wy, 7, 6.5 * f, 0, 0, Math.PI * 2);
    bg.fill();
    bg.fillStyle = [1, 4, 5, 9].includes(i) ? '#0A1016' : 'rgba(150,235,255,.85)';
    bg.beginPath();
    bg.ellipse(wx, wy, 4.6, 4.5 * f, 0, 0, Math.PI * 2);
    bg.fill();
  }

  // a big jagged hole torn in the hull, with soot, bent plates round it, broken ribs and a fire inside;
  // the edge is a lumpy outline with many small uneven teeth, so it reads as torn metal
  const hx = 40, hth = 1.0, hw = 60, hh = 0.4, TEETH = 34;
  const jag = (k: number, wob = 0, dr = 0): [number, number][] =>
    Array.from({ length: TEETH }, (_, i) => {
      const a = (i / TEETH) * Math.PI * 2;
      const lump = 1 + 0.2 * Math.sin(a * 2 + 0.6) + 0.12 * Math.cos(a * 3 + 1.9);
      const tooth = (i % 2 ? -0.1 : 0.06) * (1 + Math.sin(i * 4.1)) + (i % 7 === 3 ? 0.22 : 0);
      const rr = (lump + tooth) * k + Math.sin(i * 7.3) * wob;
      return at(hx + Math.cos(a) * hw * rr, hth + Math.sin(a) * hh * rr, dr);
    });
  const [sx, sy2] = at(hx, hth), soot = bg.createRadialGradient(sx, sy2, 20, sx, sy2, 105);
  soot.addColorStop(0, 'rgba(10,6,4,.8)');
  soot.addColorStop(1, 'rgba(10,6,4,0)');
  poly(jag(1.9), soot);
  poly(jag(1.16, 0.08), '#5A6474');
  poly(jag(1.08, 0.05), '#8E98A8');
  poly(jag(1.03), '#3A4250');
  const hole = jag(1);
  poly(hole, '#06070B');
  poly(jag(0.82, 0.08, -8), '#14161C');
  bg.save();
  bg.beginPath();
  hole.forEach(([x, y], i) => (i ? bg.lineTo(x, y) : bg.moveTo(x, y)));
  bg.clip();
  const [fx, fy] = at(hx + 8, hth + 0.15, -10), fire = bg.createRadialGradient(fx, fy, 0, fx, fy, 50);
  fire.addColorStop(0, `rgba(255,170,60,${0.75 + Math.sin(t * 9) * 0.15})`);
  fire.addColorStop(0.5, 'rgba(200,60,20,.45)');
  fire.addColorStop(1, 'rgba(60,10,0,0)');
  bg.fillStyle = fire;
  bg.fillRect(fx - 90, fy - 90, 180, 180);
  bg.strokeStyle = '#2A2E38';
  bg.lineWidth = 4;
  for (const dx of [-30, 0, 30]) {
    bg.beginPath();
    for (let j = 0; j <= 8; j++) {
      const [x, y] = at(hx + dx, hth - 0.6 + (1.2 * j) / 8, -8);
      if (j) bg.lineTo(x, y);
      else bg.moveTo(x, y);
    }
    bg.stroke();
  }
  bg.restore();

  // the flat end of the skirt faces back and towards us, with a ring of thrusters set into it
  const disc = (x: number, cyy: number, czz: number, r: number): [number, number][] =>
    Array.from({ length: 28 }, (_, i) => {
      const u = (i / 28) * Math.PI * 2;
      return flat(turn(x, cyy + r * Math.cos(u), czz + r * Math.sin(u)));
    });
  poly(disc(X1, 0, 0, RE), '#8A96A8');
  poly(disc(X1, 0, 0, RE * 0.9), '#1C212C');
  const RING = 8, rho = RE * 0.6, nr = 19;
  const NOZ = Array.from({ length: RING }, (_, i) => {
    const a = (i / RING) * Math.PI * 2 + ROLL;
    return [-rho * Math.cos(a), rho * Math.sin(a)] as const;
  });
  const [ex, ey] = flat(turn(X1 + 30, 0, 0));
  glowDisc(ex, ey, RE * 1.3, 'rgba(255,120,40,A)', 0.22);
  for (const [ny, nz] of NOZ) {
    poly(disc(X1, ny, nz, nr * 1.15), '#5A6478');
    poly(disc(X1, ny, nz, nr), '#07080C');
  }
  for (const [ny, nz] of NOZ) {
    const [gx, gy] = flat(turn(X1 + 4, ny, nz)), g = bg.createRadialGradient(gx, gy, 0, gx, gy, nr * 0.95);
    g.addColorStop(0, 'rgba(255,245,210,.95)');
    g.addColorStop(0.45, 'rgba(255,150,50,.75)');
    g.addColorStop(1, 'rgba(255,90,20,0)');
    bg.fillStyle = g;
    bg.beginPath();
    bg.arc(gx, gy, nr * 0.95, 0, Math.PI * 2);
    bg.fill();
  }
  bg.restore();
  const smoke = at(hx, hth);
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
  plume(-215, W - 6, t * 1.4, '#D8E4E8', 9, 1.6, 0.9);
  {
    // the smoke rises from the hole: its place in the district, through the ship's scale, lift and tilt
    const [hxx, hy] = smoke, c = Math.cos(SHIP.tilt), sn = Math.sin(SHIP.tilt);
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
