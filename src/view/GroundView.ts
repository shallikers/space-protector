/**
 * The ground strip in front of the mountains, where the men will stand.
 * It looks the same all along, so it simply travels with the camera.
 */
import * as THREE from 'three';
import { tuning } from '../tuning';

export class GroundView {
  readonly object = new THREE.Group();

  constructor() {
    const t = tuning.terrain;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(400, t.groundHeight + 40),
      new THREE.MeshStandardMaterial({ color: t.groundColour, roughness: 1 }),
    );
    ground.position.set(0, (t.groundHeight - 40) / 2, t.groundDepth);
    const edge = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 0.06),
      new THREE.MeshBasicMaterial({ color: tuning.colours.groundEdge }),
    );
    edge.position.set(0, t.groundHeight, t.groundDepth + 0.01);
    this.object.add(ground, edge);
  }

  follow(cameraX: number): void {
    this.object.position.x = cameraX;
  }
}
