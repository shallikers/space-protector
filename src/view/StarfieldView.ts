/**
 * A placeholder starfield, far behind the mountains. It is replaced by the
 * Space Shards starfield when the shared library arrives.
 */
import * as THREE from 'three';
import { SeededRandom } from '../core/random';
import { tuning } from '../tuning';
import { RepeatedStrip } from './repeat';

export class StarfieldView {
  readonly #strip: RepeatedStrip;

  constructor(worldWidth: number) {
    const s = tuning.starfield;
    const random = new SeededRandom(tuning.terrain.seed + 7);
    const positions = new Float32Array(s.count * 3);
    const colours = new Float32Array(s.count * 3);
    const base = new THREE.Color(s.colour);
    for (let i = 0; i < s.count; i++) {
      positions.set([random.range(0, worldWidth), random.range(-5, 70), s.depth + random.range(-8, 8)], i * 3);
      const brightness = random.range(0.25, 1);
      colours.set([base.r * brightness, base.g * brightness, base.b * brightness], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    const material = new THREE.PointsMaterial({ size: s.size, sizeAttenuation: false, vertexColors: true });
    this.#strip = new RepeatedStrip(() => new THREE.Points(geometry, material), worldWidth);
  }

  get object(): THREE.Object3D {
    return this.#strip.object;
  }

  follow(cameraX: number): void {
    this.#strip.follow(cameraX);
  }
}
