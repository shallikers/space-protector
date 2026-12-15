/**
 * Places copies of a looping strip side by side, so the strip always covers the view.
 *
 * Each strip is exactly one world wide. Three copies, centred on the copy nearest
 * the camera, cover the view wherever the camera is, so the join is never seen.
 */
import * as THREE from 'three';

export class RepeatedStrip {
  readonly object = new THREE.Group();
  readonly #width: number;

  constructor(make: () => THREE.Object3D, width: number) {
    this.#width = width;
    for (let i = -1; i <= 1; i++) {
      const copy = make();
      copy.position.x = i * width;
      this.object.add(copy);
    }
  }

  /** Moves the copies so the middle one is the one nearest the camera. */
  follow(cameraX: number): void {
    this.object.position.x = Math.round(cameraX / this.#width) * this.#width;
  }
}
