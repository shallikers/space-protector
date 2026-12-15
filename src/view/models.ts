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
}

export function makeLander(): LanderModel {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), mat(0x7cff6b));
  body.scale.set(1.3, 0.62, 1.3);
  g.add(body);
  const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), mat(0xfff1d6, { emissive: 0x333333 }));
  dome.position.y = 0.38;
  dome.scale.set(1, 0.7, 1);
  g.add(dome);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.1, 4, 10), mat(0x2e7a3a));
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  const claws: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i * Math.PI * 2) / 3;
    const hinge = new THREE.Group();
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.75, 0.09), mat(0x2e7a3a));
    leg.position.set(0.5, -0.45, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 4), mat(0x7cff6b));
    tip.position.set(0.5, -0.92, 0);
    tip.rotation.x = Math.PI;
    hinge.add(leg, tip);
    arm.add(hinge);
    g.add(arm);
    claws.push(hinge);
  }
  return { root: g, claws };
}

export interface EggModel {
  root: THREE.Group;
  seams: THREE.Mesh<THREE.IcosahedronGeometry, THREE.MeshBasicMaterial>;
  light: THREE.Mesh;
}

export function makeEgg(): EggModel {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), mat(0x8a4fd8, { emissive: 0x2a0f4a }));
  shell.scale.set(1, 1.3, 1);
  g.add(shell);
  const seams = new THREE.Mesh(new THREE.IcosahedronGeometry(0.905, 1), new THREE.MeshBasicMaterial({ color: 0xff86c4, wireframe: true, transparent: true, opacity: 0.5 }));
  seams.scale.set(1, 1.3, 1);
  g.add(seams);
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), flat(0xfff1d6));
  light.position.set(0, 1.22, 0);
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

export interface ManModel {
  root: THREE.Group;
  /** The waving arm. */
  arm: THREE.Group;
  /** The body and limb materials, recoloured by theme. */
  body: THREE.MeshStandardMaterial;
  limbs: THREE.MeshStandardMaterial;
}

export function makeMan(): ManModel {
  const g = new THREE.Group();
  const c = mat(0xffe08a), d = mat(0xb8964a);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), c);
  head.position.y = 1.15;
  g.add(head);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.24), c);
  torso.position.y = 0.72;
  g.add(torso);
  for (const x of [-0.12, 0.12]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.16), d);
    l.position.set(x, 0.22, 0);
    g.add(l);
  }
  const la = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.14), d);
  la.position.set(-0.3, 0.7, 0);
  la.rotation.z = -0.15;
  g.add(la);
  const arm = new THREE.Group();
  arm.position.set(0.25, 0.95, 0);
  const ra = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.14), d);
  ra.position.y = 0.22;
  arm.add(ra);
  g.add(arm);
  return { root: g, arm, body: c, limbs: d };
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
