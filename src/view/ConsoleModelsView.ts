/**
 * The small 3D models in the console: a row of ships for lives, and a row of
 * smart bombs. They show placeholder counts until the game rules arrive.
 *
 * They are drawn with a flat camera measured in design pixels, so they line up
 * with the panel boxes drawn in SVG.
 */
import * as THREE from 'three';
import type { ScreenLayout } from '../screen/layout';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../screen/layout';
import { tuning } from '../tuning';
import { buildShipModel } from './shipModel';

export class ConsoleModelsView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(0, STAGE_WIDTH, 0, -STAGE_HEIGHT, -200, 200);
  readonly #ships: THREE.Object3D[] = [];
  readonly #bombs: THREE.Object3D[] = [];
  #time = 0;

  constructor() {
    const l = tuning.light;
    const sun = new THREE.DirectionalLight(l.colour, l.intensity);
    sun.position.set(...l.direction);
    this.scene.add(new THREE.AmbientLight(l.ambientColour, l.ambientIntensity), sun);

    const shipScale = tuning.panel.iconShipLength / tuning.ship.length;
    for (let i = 0; i < tuning.panel.placeholderShips; i++) {
      const { root, jet } = buildShipModel();
      jet.visible = false;
      const holder = new THREE.Group();
      holder.add(root);
      holder.scale.setScalar(shipScale);
      holder.rotation.set(0.5, -0.35, 0);
      this.#ships.push(holder);
      this.scene.add(holder);
    }

    const bombMaterial = new THREE.MeshStandardMaterial({ color: tuning.colours.smartBomb, roughness: 0.35, flatShading: true, emissive: tuning.colours.smartBomb, emissiveIntensity: 0.2 });
    const capMaterial = new THREE.MeshStandardMaterial({ color: tuning.colours.smartBombCap, roughness: 0.4, flatShading: true });
    for (let i = 0; i < tuning.panel.placeholderBombs; i++) {
      const bomb = new THREE.Group();
      bomb.add(new THREE.Mesh(new THREE.IcosahedronGeometry(11, 0), bombMaterial));
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4.5, 6, 6), capMaterial);
      cap.position.y = 12;
      bomb.add(cap);
      this.#bombs.push(bomb);
      this.scene.add(bomb);
    }
  }

  /** Lines the models up in their console boxes. */
  setLayout(layout: ScreenLayout): void {
    const ships = layout.shipsBox;
    const rowY = -(ships.y + ships.h * 0.62);
    this.#ships.forEach((ship, i) => ship.position.set(ships.x + 36 + i * tuning.panel.iconSpacing, rowY, 0));
    const bombs = layout.bombsBox;
    this.#bombs.forEach((bomb, i) => bomb.position.set(bombs.x + bombs.w - 30 - i * tuning.panel.iconSpacing, rowY, 0));
  }

  update(dt: number): void {
    this.#time += dt;
    this.#bombs.forEach((bomb, i) => (bomb.rotation.y = this.#time * tuning.panel.bombSpin + i));
  }
}
