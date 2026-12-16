/**
 * The low-poly models: the ship, the lander, the egg, the dart, a man, the
 * dynamite smart bomb and the 3D title letters. Each returns a three.js group
 * with handles to the parts that move.
 */
import * as THREE from 'three';
import { GLYPHS } from '../letters/glyphs';
import { flat, glowMat, mat } from './materials';

export interface ShipModel {
  root: THREE.Group;
  /** The inner group banks; the root turns. */
  inner: THREE.Group;
  flame: THREE.Group;
}

export function makeShip(): ShipModel {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 2.2, 6), mat(0xd6dbe6));
  body.rotation.z = Math.PI / 2;
  body.scale.set(1, 1, 0.8);
  g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 6), mat(0xe8ecf2));
  nose.rotation.z = -Math.PI / 2;
  nose.position.x = 1.65;
  nose.scale.set(1, 1, 0.8);
  g.add(nose);
  const ws = new THREE.Shape();
  ws.moveTo(0.5, 0);
  ws.lineTo(-0.9, 1.9);
  ws.lineTo(-1.3, 1.9);
  ws.lineTo(-0.7, 0);
  ws.closePath();
  const wg = new THREE.ExtrudeGeometry(ws, { depth: 0.07, bevelEnabled: false });
  const w1 = new THREE.Mesh(wg, mat(0xc4cbd7));
  w1.rotation.x = Math.PI / 2;
  w1.position.set(0, 0.02, 0.15);
  g.add(w1);
  const w2 = new THREE.Mesh(wg, mat(0xc4cbd7));
  w2.rotation.x = -Math.PI / 2;
  w2.position.set(0, -0.05, -0.15);
  g.add(w2);
  const fs = new THREE.Shape();
  fs.moveTo(-0.55, 0);
  fs.lineTo(-1.15, 0.8);
  fs.lineTo(-1.4, 0.8);
  fs.lineTo(-1.15, 0);
  fs.closePath();
  const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.05, bevelEnabled: false });
  for (const z of [0.2, -0.25]) {
    const fin = new THREE.Mesh(fg, mat(0xbfc7d4));
    fin.position.set(0, 0.15, z);
    fin.rotation.x = z > 0 ? -0.25 : 0.25;
    g.add(fin);
  }
  const canopy = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mat(0xffc21f, { emissive: 0x6a4a00, roughness: 0.3, metalness: 0.4 }));
  canopy.scale.set(1.5, 0.55, 0.7);
  canopy.position.set(0.75, 0.28, 0);
  g.add(canopy);
  for (const z of [0.31, -0.31]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 0.02), flat(0xff4fa8));
    s.position.set(0.05, 0.02, z);
    g.add(s);
  }
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.3, 6), mat(0x55657c));
  noz.rotation.z = Math.PI / 2;
  noz.position.x = -1.2;
  g.add(noz);
  const flame = new THREE.Group();
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.2, 8), glowMat(0xff8a2a));
  f1.rotation.z = Math.PI / 2;
  f1.position.x = -0.6;
  flame.add(f1);
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.8, 8), glowMat(0xfff1d6));
  f2.rotation.z = Math.PI / 2;
  f2.position.x = -0.4;
  flame.add(f2);
  flame.position.x = -1.35;
  g.add(flame);
  const root = new THREE.Group();
  root.add(g);
  return { root, inner: g, flame };
}

export interface LanderModel {
  root: THREE.Group;
  claws: THREE.Group[];
  /** Its own materials, so a mutant can take on its colours: the bright body and tips, the dark ring and legs, and the dome. */
  bright: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  dome: THREE.MeshStandardMaterial;
}

/** A lander's colours, and a mutant's: the bright body and tips, the dark ring and legs. */
export const LANDER_COLOURS = { bright: 0x7cff6b, dark: 0x2e7a3a } as const;
export const MUTANT_COLOURS = { bright: 0xb45cff, dark: 0xd81e4a } as const;

export function makeLander(): LanderModel {
  const g = new THREE.Group();
  const bright = mat(LANDER_COLOURS.bright), dark = mat(LANDER_COLOURS.dark), domeMat = mat(0xfff1d6, { emissive: 0x333333 });
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), bright);
  body.scale.set(1.3, 0.62, 1.3);
  g.add(body);
  const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), domeMat);
  dome.position.y = 0.38;
  dome.scale.set(1, 0.7, 1);
  g.add(dome);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.1, 4, 10), dark);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  const claws: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i * Math.PI * 2) / 3;
    const hinge = new THREE.Group();
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.75, 0.09), dark);
    leg.position.set(0.5, -0.45, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 4), bright);
    tip.position.set(0.5, -0.92, 0);
    tip.rotation.x = Math.PI;
    hinge.add(leg, tip);
    arm.add(hinge);
    g.add(arm);
    claws.push(hinge);
  }
  return { root: g, claws, bright, dark, dome: domeMat };
}

export interface EggModel {
  root: THREE.Group;
  seams: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  light: THREE.Mesh;
}

/** The egg's stripes: black and red bands round its long axis. */
const EGG_STRIPES = { red: 0xd81e2a, black: 0x2a2226 } as const;

/** The egg's outline along its long axis, from the nose to the tail: [position along, radius]. Fatter towards the tail. */
const EGG_PROFILE: ReadonlyArray<readonly [number, number]> = [
  [1.3, 0], [1.16, 0.42], [0.86, 0.7], [0.48, 0.86], [0.06, 0.92], [-0.38, 0.9], [-0.8, 0.76], [-1.1, 0.5], [-1.26, 0.22], [-1.3, 0],
];

/**
 * The egg: lying on its side, with its long axis across the screen, in black and
 * red bands. It is turned like wood on a lathe, so each band is a clean ring of
 * faces. It spins about its long axis. The Morse light sits on its nose.
 */
export function makeEgg(): EggModel {
  const g = new THREE.Group();
  // Lathed round the vertical, then laid on its side.
  const outline = EGG_PROFILE.map(([along, r]) => new THREE.Vector2(r, along));
  // Smooth normals are worked out before the faces are split, so each band reads as one ring.
  const geo = new THREE.LatheGeometry(outline, 14).toNonIndexed();
  geo.rotateZ(-Math.PI / 2);
  const pos = geo.getAttribute('position');
  const colours: number[] = [];
  const red = new THREE.Color(EGG_STRIPES.red), black = new THREE.Color(EGG_STRIPES.black);
  for (let i = 0; i < pos.count; i += 3) {
    // Each face takes the colour of the band of the outline it sits in.
    const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    let band = 0;
    while (band < EGG_PROFILE.length - 2 && x < (EGG_PROFILE[band + 1]?.[0] ?? 0)) band++;
    const col = band % 2 === 0 ? black : red;
    for (let k = 0; k < 3; k++) colours.push(col.r, col.g, col.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  // Glossy, so the black bands catch the light against the night sky.
  g.add(new THREE.Mesh(geo, mat(0xffffff, { vertexColors: true, flatShading: false, roughness: 0.25, metalness: 0.35 })));
  // A faint glowing ring where each band meets the next, which pulses.
  const ring: number[] = [];
  const sides = 14;
  for (let b = 1; b < EGG_PROFILE.length - 1; b++) {
    const [along, r] = EGG_PROFILE[b] ?? [0, 0];
    for (let k = 0; k < sides; k++) {
      const a0 = (k / sides) * Math.PI * 2, a1 = ((k + 1) / sides) * Math.PI * 2;
      ring.push(along, -Math.sin(a0) * r * 1.01, Math.cos(a0) * r * 1.01, along, -Math.sin(a1) * r * 1.01, Math.cos(a1) * r * 1.01);
    }
  }
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute('position', new THREE.Float32BufferAttribute(ring, 3));
  const seams = new THREE.LineSegments(ringGeo, new THREE.LineBasicMaterial({ color: 0xff3a3a, transparent: true, opacity: 0.3 }));
  g.add(seams);
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), flat(0xfff1d6));
  light.position.set(1.36, 0, 0);
  g.add(light);
  return { root: g, seams, light };
}

export interface DartModel {
  root: THREE.Group;
  jet: THREE.Mesh;
}

export function makeDart(): DartModel {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 3), mat(0xff6a9a, { emissive: 0x5a1030 }));
  b.rotation.z = -Math.PI / 2;
  g.add(b);
  const jet = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 6), glowMat(0xff8a2a));
  jet.rotation.z = Math.PI / 2;
  jet.position.x = -0.5;
  g.add(jet);
  return { root: g, jet };
}

export interface MissileModel {
  root: THREE.Group;
  /** The rocket's flame: it grows when the missile fires harder near the ship. */
  jet: THREE.Mesh;
}

/** A little missile pointing along +x: a red body, a white nose, and a glowing jet. */
export function makeMissile(): MissileModel {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 5), mat(0xe8402a, { emissive: 0x401008 }));
  body.rotation.z = Math.PI / 2;
  g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 5), mat(0xfff1d6, { emissive: 0x333333 }));
  nose.rotation.z = -Math.PI / 2;
  nose.position.x = 0.5;
  g.add(nose);
  const jet = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.6, 6), glowMat(0xffc21f));
  jet.rotation.z = Math.PI / 2;
  jet.geometry.translate(0, 0.3, 0);
  jet.position.x = -0.35;
  g.add(jet);
  return { root: g, jet };
}

export interface ManModel {
  root: THREE.Group;
  /** Hangs from the parachute: it swings, and the man hangs below it. */
  hang: THREE.Group;
  /** The man himself, below the parachute. It squashes when his knees bend. */
  figure: THREE.Group;
  /** Hinges at the shoulders and hips. They turn about z to swing to the sides, and about x to swing forwards. */
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  chute: THREE.Group;
  /** The parachute's own materials, so it can fade out after landing. */
  chuteMats: THREE.Material[];
  /** The body and limb materials, recoloured by theme. */
  body: THREE.MeshStandardMaterial;
  limbs: THREE.MeshStandardMaterial;
}

/** The height of the parachute's canopy above his feet, in model units. */
export const CHUTE_HEIGHT = 2.7;

export function makeMan(): ManModel {
  const root = new THREE.Group();
  const hang = new THREE.Group();
  hang.position.y = CHUTE_HEIGHT;
  root.add(hang);
  const figure = new THREE.Group();
  figure.position.y = -CHUTE_HEIGHT;
  hang.add(figure);
  const c = mat(0xffe08a), d = mat(0xb8964a);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), c);
  head.position.y = 1.15;
  figure.add(head);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.24), c);
  torso.position.y = 0.72;
  figure.add(torso);
  /** A limb hanging down from a hinge. */
  const limb = (x: number, y: number, w: number, h: number, depth: number): THREE.Group => {
    const hinge = new THREE.Group();
    hinge.position.set(x, y, 0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), d);
    m.position.y = -h / 2;
    hinge.add(m);
    figure.add(hinge);
    return hinge;
  };
  const legL = limb(-0.12, 0.47, 0.14, 0.5, 0.16);
  const legR = limb(0.12, 0.47, 0.14, 0.5, 0.16);
  const armL = limb(-0.27, 0.95, 0.12, 0.48, 0.14);
  const armR = limb(0.27, 0.95, 0.12, 0.48, 0.14);

  // The parachute: a low-poly canopy in yellow and purple panels, with four lines down to his hands.
  const chute = new THREE.Group();
  const canopyGeo = new THREE.SphereGeometry(1, 8, 2, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
  const colours: number[] = [];
  const yellow = new THREE.Color(0xffc21f), purple = new THREE.Color(0x8a4fd8);
  const pos = canopyGeo.getAttribute('position');
  for (let i = 0; i < pos.count; i += 3) {
    // Each panel takes its colour from the angle round the canopy at its middle.
    const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, z = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const panel = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 8) % 2;
    const col = panel ? yellow : purple;
    for (let k = 0; k < 3; k++) colours.push(col.r, col.g, col.b);
  }
  canopyGeo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  const canopyMat = mat(0xffffff, { vertexColors: true, side: THREE.DoubleSide, transparent: true });
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.scale.set(1.15, 0.55, 1.15);
  chute.add(canopy);
  const linePts: number[] = [];
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) linePts.push(x * 1.1, 0, z * 1.1, x * 0.15, -CHUTE_HEIGHT + 1.45, z * 0.08);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: 0.8 });
  chute.add(new THREE.LineSegments(lineGeo, lineMat));
  hang.add(chute);
  return { root, hang, figure, armL, armR, legL, legR, chute, chuteMats: [canopyMat, lineMat], body: c, limbs: d };
}

export interface DynamiteModel {
  root: THREE.Group;
  /** The fuse's path: the spark travels down it as it burns. */
  curve: THREE.CatmullRomCurve3;
  spark: THREE.Mesh;
}

export function makeDynamite(): DynamiteModel {
  const g = new THREE.Group();
  const stickG = new THREE.CylinderGeometry(0.22, 0.22, 1.5, 8), red = mat(0xe8402a, { roughness: 0.7 }), cap = mat(0xf2d6b0);
  for (const [x, z] of [[-0.24, -0.12], [0.24, -0.12], [0, 0.27]] as const) {
    const s = new THREE.Mesh(stickG, red);
    s.position.set(x, 0, z);
    g.add(s);
    const c1 = new THREE.Mesh(new THREE.CircleGeometry(0.22, 8), cap);
    c1.rotation.x = -Math.PI / 2;
    c1.position.set(x, 0.751, z);
    g.add(c1);
  }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.22, 10, 1, true), mat(0x3a2a1e, { side: THREE.DoubleSide }));
  g.add(band);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.75, 0.27), new THREE.Vector3(0.05, 1.05, 0.2), new THREE.Vector3(0.3, 1.25, 0), new THREE.Vector3(0.55, 1.2, -0.1)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.04, 5), mat(0x2a2018)));
  const spark = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), glowMat(0xffe08a));
  g.add(spark);
  return { root: g, curve, spark };
}

const letterGeometry = new Map<string, THREE.ExtrudeGeometry>();

/** A 3D letter: the glyph outline extruded, with a small bevel. Built once for each letter. */
export function glyphGeometry(ch: string): THREE.ExtrudeGeometry | null {
  const cached = letterGeometry.get(ch);
  if (cached) return cached;
  const parts = GLYPHS[ch];
  if (!parts) return null;
  const shapes = parts.map((p) => {
    const s = new THREE.Shape(p.o.map(([x, y]) => new THREE.Vector2(x, y)));
    s.holes = p.h.map((h) => new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
    return s;
  });
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1 });
  geo.translate(-0.5, -0.65, 0);
  letterGeometry.set(ch, geo);
  return geo;
}

/** The gold of the letters: a bright face and a dark amber side. */
export const goldFace = (): THREE.MeshStandardMaterial => mat(0xffc21f, { metalness: 0.35, roughness: 0.35, emissive: 0x2a1a00 });
export const goldSide = (): THREE.MeshStandardMaterial => mat(0x7a2e0c, { metalness: 0.2 });
