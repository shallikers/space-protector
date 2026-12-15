/**
 * The explosion system: fire, sparks, smoke, flying shards of the model and a
 * shockwave ring, in three sizes plus the huge far blasts of the title screen.
 *
 * Particles are soft round points drawn by a small shader. Every part comes
 * from a fixed pool, so nothing is created while the game runs. There are two
 * of these: one on the play plane, and one on the far plane behind the back
 * range. The rules ask for a blast; this view draws it.
 */
import * as THREE from 'three';
import type { BlastRequest, BlastSize } from '../game/Blasts';
import { tuning } from '../tuning';
import type { Flash } from '../backdrop/BackdropView';
import { DEPTH } from './depth';
import { glowMat, mat } from './materials';

type Rgba = readonly [number, number, number, number];
/** A colour ramp: points in a particle's life from 0 to 1, each with a colour. */
type Ramp = ReadonlyArray<readonly [number, Rgba]>;

const FIRE: Ramp = [[0, [1, 0.9, 0.55, 0.38]], [0.12, [1, 0.7, 0.26, 0.42]], [0.35, [1, 0.42, 0.14, 0.36]], [0.62, [0.85, 0.18, 0.42, 0.28]], [0.85, [0.45, 0.12, 0.58, 0.16]], [1, [0.22, 0.06, 0.32, 0]]];
const PLASMA: Ramp = [[0, [0.8, 0.95, 1, 0.34]], [0.2, [0.4, 0.85, 1, 0.34]], [0.5, [1, 0.35, 0.72, 0.3]], [0.8, [0.5, 0.18, 0.78, 0.16]], [1, [0.18, 0.05, 0.3, 0]]];
const SPARK: Ramp = [[0, [1, 1, 0.9, 1]], [0.4, [1, 0.82, 0.35, 1]], [1, [1, 0.4, 0.1, 0]]];
const SMOKE: Ramp = [[0, [0.35, 0.18, 0.35, 0]], [0.12, [0.32, 0.16, 0.34, 0.55]], [0.6, [0.2, 0.1, 0.24, 0.4]], [1, [0.1, 0.05, 0.14, 0]]];
const CORE: Ramp = [[0, [1, 1, 0.95, 0.7]], [0.3, [1, 0.8, 0.45, 0.4]], [1, [1, 0.45, 0.25, 0]]];
const CORE_HUGE: Ramp = [[0, [1, 0.92, 0.75, 0.42]], [0.3, [1, 0.7, 0.38, 0.26]], [1, [1, 0.4, 0.3, 0]]];

const VERTEX = `attribute float size; attribute vec4 col; varying vec4 vCol; uniform float dpr;
void main(){ vCol = col; gl_PointSize = size * dpr; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAGMENT = `varying vec4 vCol; uniform float gain;
void main(){ vec2 c = gl_PointCoord - .5; float d = length(c) * 2.; float a = clamp(1. - d, 0., 1.); a = a * a * (3. - 2. * a); gl_FragColor = vec4(vCol.rgb * vCol.a * a, vCol.a * a) * gain; }`;

interface Particle {
  life: number;
  max: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  rise: number;
  s0: number;
  s1: number;
  ramp: Ramp;
}

type Spawn = Omit<Particle, 'max'>;

/** A fixed pool of soft particles, drawn in one go as points. */
class ParticlePool {
  readonly #particles: Particle[];
  readonly #pos: Float32Array;
  readonly #size: Float32Array;
  readonly #col: Float32Array;
  readonly #geo = new THREE.BufferGeometry();
  #next = 0;

  constructor(scene: THREE.Scene, private readonly max: number, additive: boolean, private readonly z: number, dpr: number, gain: number) {
    this.#pos = new Float32Array(max * 3);
    this.#size = new Float32Array(max);
    this.#col = new Float32Array(max * 4);
    this.#geo.setAttribute('position', new THREE.BufferAttribute(this.#pos, 3));
    this.#geo.setAttribute('size', new THREE.BufferAttribute(this.#size, 1));
    this.#geo.setAttribute('col', new THREE.BufferAttribute(this.#col, 4));
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: { dpr: { value: dpr }, gain: { value: gain } },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: additive ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: additive ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
    });
    const points = new THREE.Points(this.#geo, material);
    points.frustumCulled = false;
    points.renderOrder = additive ? 20 : 10;
    scene.add(points);
    this.#particles = Array.from({ length: max }, () => ({ life: 0, max: 1, x: 0, y: 0, vx: 0, vy: 0, drag: 0, rise: 0, s0: 0, s1: 0, ramp: FIRE }));
  }

  clear(): void {
    for (const p of this.#particles) p.life = 0;
  }

  spawn(o: Spawn): void {
    const p = this.#particles[this.#next];
    this.#next = (this.#next + 1) % this.max;
    if (p) Object.assign(p, o, { max: o.life });
  }

  update(dt: number, toX: (x: number) => number): void {
    const pos = this.#pos, size = this.#size, col = this.#col;
    this.#particles.forEach((p, i) => {
      if (p.life <= 0) {
        size[i] = 0;
        return;
      }
      p.life -= dt;
      const t = 1 - Math.max(0, p.life) / p.max;
      const dr = Math.exp(-p.drag * dt);
      p.vx *= dr;
      p.vy = p.vy * dr + p.rise * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      pos[i * 3] = toX(p.x);
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = this.z;
      const e = 1 - Math.pow(1 - t, 2);
      size[i] = p.s0 + (p.s1 - p.s0) * e;
      const R = p.ramp;
      let k = 0;
      while (k < R.length - 2 && t > (R[k + 1]?.[0] ?? 1)) k++;
      const a = R[k], b = R[k + 1];
      if (a && b) {
        const u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
        for (let c = 0; c < 4; c++) col[i * 4 + c] = a[1][c]! + (b[1][c]! - a[1][c]!) * u; // eslint-style note: c is 0..3, always inside an Rgba
      }
      if (p.life <= 0) size[i] = 0;
    });
    for (const name of ['position', 'size', 'col']) {
      const attr = this.#geo.getAttribute(name);
      attr.needsUpdate = true;
    }
  }
}

interface Shard {
  mesh: THREE.Mesh<THREE.TetrahedronGeometry, THREE.MeshStandardMaterial>;
  life: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
}

interface Ring {
  mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  t: number;
  r: number;
  x: number;
  y: number;
}

const rr = (range: readonly number[]): number => (range[0] ?? 0) + Math.random() * ((range[1] ?? 0) - (range[0] ?? 0));
const rnd = (a: number, b: number): number => a + Math.random() * (b - a);

export class ExplosionsView {
  /** The glows of current explosions, which the backdrop paints on its layers. */
  readonly flashes: Flash[] = [];
  readonly #fire: ParticlePool;
  readonly #smoke: ParticlePool;
  readonly #shards: Shard[];
  readonly #rings: Ring[];
  #nextShard = 0;
  #nextRing = 0;

  /** `toX` turns a world position into a position on screen, for this system's plane. */
  constructor(scene: THREE.Scene, private readonly toX: (x: number) => number, dpr: number, gain = 1) {
    const e = tuning.explosions;
    this.#fire = new ParticlePool(scene, e.firePool, true, DEPTH.explosionFire, dpr, gain);
    this.#smoke = new ParticlePool(scene, e.smokePool, false, DEPTH.explosionSmoke, dpr, gain);
    const shardGeo = new THREE.TetrahedronGeometry(1, 0);
    this.#shards = Array.from({ length: e.shardPool }, () => {
      const mesh = new THREE.Mesh(shardGeo, mat(0xffc21f, { emissive: 0x222222 }));
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, life: 0, x: 0, y: 0, vx: 0, vy: 0, spin: 0 };
    });
    this.#rings = Array.from({ length: e.ringPool }, () => {
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 64), glowMat(0xff9ad0));
      mesh.visible = false;
      mesh.renderOrder = 25;
      scene.add(mesh);
      return { mesh, t: 1, r: 0, x: 0, y: 0 };
    });
  }

  boom(request: Pick<BlastRequest, 'size' | 'x' | 'y' | 'tints'>): void {
    const { size, x, y, tints } = request;
    const S = tuning.explosions.sizes[size];
    const huge = size === 'huge';
    this.#fire.spawn({ x, y, vx: 0, vy: 0, drag: 0, rise: 0, life: S.coreLife, s0: S.core, s1: S.core * 0.3, ramp: huge ? CORE_HUGE : CORE });
    for (let i = 0; i < S.fire; i++) {
      const a = Math.random() * Math.PI * 2, v = rr(S.sp) * Math.pow(Math.random(), 0.45), s0 = rr(S.s);
      this.#fire.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.85 + S.lift * Math.random(), drag: 2.3, rise: 26, life: rr(S.life), s0, s1: s0 * S.grow, ramp: Math.random() < 0.28 ? PLASMA : FIRE });
    }
    const top = S.sp[1];
    for (let i = 0; i < S.sparks; i++) {
      const a = Math.random() * Math.PI * 2, v = rnd(top * 0.7, top * 1.6);
      this.#fire.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.4, rise: -160, life: rnd(0.4, 1.1), s0: rnd(3, 6), s1: 1.5, ramp: SPARK });
    }
    for (let i = 0; i < S.smoke; i++) {
      const a = Math.random() * Math.PI * 2, v = rnd(20, top * 0.45), s0 = rnd(S.s[0] * 1.5, S.s[1] * 1.6);
      this.#smoke.spawn({ x: x + Math.cos(a) * 10, y: y + Math.sin(a) * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v + S.lift * 0.6 * Math.random(), drag: 1.6, rise: 34, life: rnd(S.life[0] * 1.6, S.life[1] * 1.9), s0, s1: s0 * 2.2, ramp: SMOKE });
    }
    for (let i = 0; i < S.shards; i++) {
      const s = this.#shards[this.#nextShard++ % this.#shards.length];
      if (!s) continue;
      const a = Math.random() * Math.PI * 2, v = rnd(80, top * 0.9);
      Object.assign(s, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 60, life: rnd(0.7, 1.5), spin: rnd(-14, 14) });
      s.mesh.material.color.setHex(tints[i % tints.length] ?? 0xffc21f);
      s.mesh.scale.setScalar(rnd(2.5, 6) * S.shardScale);
      s.mesh.visible = true;
    }
    if (S.ring) {
      const r = this.#rings[this.#nextRing++ % this.#rings.length];
      if (r) {
        Object.assign(r, { t: 0, r: S.ring, x, y });
        r.mesh.visible = true;
      }
    }
    this.flashes.push({ x, y, r: S.flash, life: S.flashLife, max: S.flashLife });
  }

  /** Moves everything on by dt, which is slowed while the smart bomb flies. */
  update(dt: number): void {
    const toX = this.toX;
    this.#fire.update(dt, toX);
    this.#smoke.update(dt, toX);
    for (const s of this.#shards) {
      if (s.life <= 0) continue;
      s.life -= dt;
      s.vx *= Math.exp(-1.5 * dt);
      s.vy = s.vy * Math.exp(-1.5 * dt) - 220 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.mesh.position.set(toX(s.x), s.y, DEPTH.explosionShards);
      s.mesh.rotation.x += s.spin * dt;
      s.mesh.rotation.y += s.spin * 0.7 * dt;
      if (s.life <= 0) s.mesh.visible = false;
    }
    for (const r of this.#rings) {
      if (r.t >= 1) continue;
      r.t += dt / (r.r > 500 ? 0.8 : 0.55);
      const e = 1 - Math.pow(1 - Math.min(1, r.t), 3);
      r.mesh.scale.setScalar(10 + e * r.r);
      r.mesh.position.set(toX(r.x), r.y, DEPTH.explosionRings);
      r.mesh.material.opacity = Math.max(0, 1 - r.t) * 0.55;
      if (r.t >= 1) r.mesh.visible = false;
    }
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      if (!f) continue;
      f.life -= dt;
      if (f.life <= 0) this.flashes.splice(i, 1);
    }
  }

  clear(): void {
    this.#fire.clear();
    this.#smoke.clear();
    for (const s of this.#shards) {
      s.life = 0;
      s.mesh.visible = false;
    }
    for (const r of this.#rings) {
      r.t = 1;
      r.mesh.visible = false;
    }
    this.flashes.length = 0;
  }
}

export type { BlastSize };
