/**
 * A ship breaking apart: every part of the low-poly ship model flies off on its
 * own, tumbling, with a small flame on each. Used for the ship in play and for
 * the small ships on the console.
 *
 * The parts are copied from the ship model once, when the wreck is made, so
 * nothing is created while the game runs. A wreck can be set off again and again.
 */
import * as THREE from 'three';
import { tuning } from '../tuning';
import { glowMat } from './materials';
import type { ShipModel } from './models';

const X_AXIS = new THREE.Vector3(1, 0, 0);
const flameGeometry = new THREE.IcosahedronGeometry(0.16, 0);

interface Part {
  /** The part flies and tumbles on its pivot. The part keeps its own shape inside it. */
  pivot: THREE.Group;
  flame: THREE.Mesh;
  home: THREE.Vector3;
  v: THREE.Vector3;
  spin: THREE.Vector3;
}

export class Wreck {
  readonly root = new THREE.Group();
  /** How far through the break-up it is, from 0 to 1. Above 1, it is gone. */
  t = 2;
  readonly #parts: Part[] = [];
  readonly #life: number;
  readonly #speed: number;

  /** Copies the solid parts of a ship model. `speed` is how fast the parts fly, in model units a second. */
  constructor(model: ShipModel, life: number, speed: number) {
    this.#life = life;
    this.#speed = speed;
    const fire = glowMat(0xff8a2a);
    model.inner.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(model.inner.matrixWorld).invert();
    model.inner.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || isInside(o, model.flame)) return;
      const mesh = o.clone();
      const pivot = new THREE.Group();
      const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      m.decompose(pivot.position, mesh.quaternion, mesh.scale);
      mesh.position.set(0, 0, 0);
      const flame = new THREE.Mesh(flameGeometry, fire);
      pivot.add(mesh, flame);
      this.root.add(pivot);
      this.#parts.push({ pivot, flame, home: pivot.position.clone(), v: new THREE.Vector3(), spin: new THREE.Vector3() });
    });
    this.root.visible = false;
  }

  /** Sets the wreck off, with the ship's turn and bank, so the parts start where the ship's parts were. */
  start(yaw: number, bank: number, random: () => number = Math.random): void {
    this.t = 0;
    this.root.visible = true;
    this.root.rotation.set(0, yaw, 0);
    for (const p of this.#parts) {
      p.pivot.position.copy(p.home).applyAxisAngle(X_AXIS, bank);
      p.pivot.rotation.set(bank, 0, 0);
      p.pivot.scale.setScalar(1);
      // Each part flies out from the middle, with a kick of its own.
      const out = p.home.clone();
      if (out.lengthSq() < 0.01) out.set(random() - 0.5, random() - 0.5, random() - 0.5);
      out.normalize().multiplyScalar(this.#speed * (0.6 + random() * 0.8));
      p.v.set(out.x + (random() - 0.5) * 1.5, out.y + 0.6 + random() * 1.4, out.z + (random() - 0.5) * 1.5);
      const spin = tuning.danger.wreckSpin;
      p.spin.set((random() - 0.5) * spin, (random() - 0.5) * spin, (random() - 0.5) * spin);
    }
  }

  /** Clears the wreck away at once, as when the player goes back to the title screen. */
  stop(): void {
    this.t = 2;
    this.root.visible = false;
  }

  get active(): boolean {
    return this.t < 1;
  }

  update(dt: number): void {
    if (!this.active) {
      this.root.visible = false;
      return;
    }
    this.t += dt / this.#life;
    const shrink = Math.max(0, Math.min(1, (1 - this.t) / 0.35));
    for (const p of this.#parts) {
      p.v.y -= tuning.danger.wreckGravity * dt;
      p.v.multiplyScalar(Math.exp(-0.8 * dt));
      p.pivot.position.addScaledVector(p.v, dt);
      p.pivot.rotation.x += p.spin.x * dt;
      p.pivot.rotation.y += p.spin.y * dt;
      p.pivot.rotation.z += p.spin.z * dt;
      p.pivot.scale.setScalar(shrink);
      p.flame.scale.setScalar((0.6 + Math.random() * 0.8) * Math.max(0, 1 - this.t * 1.3));
    }
    if (!this.active) this.root.visible = false;
  }
}

function isInside(o: THREE.Object3D, parent: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === parent) return true;
  return false;
}
