/**
 * Draws the ship from its rules.
 *
 * The model sits inside three groups, as nodes in a scene tree:
 * - the tilt group tips the ship towards the viewer, so the wings show, and banks it
 *   when climbing or diving
 * - the turn group, inside it, turns the ship round to face the other way
 * - the roll group, inside that, rolls the ship about its own length
 * The turn and the roll together make the barrel roll on reverse.
 */
import * as THREE from 'three';
import { nearestImage } from '../core/wrap';
import type { Ship } from '../game/Ship';
import { tuning } from '../tuning';
import { buildShipModel } from './shipModel';

export class ShipView {
  readonly object = new THREE.Group();
  readonly #tiltGroup = new THREE.Group();
  readonly #turnGroup = new THREE.Group();
  readonly #rollGroup = new THREE.Group();
  readonly #jet: THREE.Mesh;
  #time = 0;

  constructor() {
    const { root, jet } = buildShipModel();
    this.#jet = jet;
    this.#rollGroup.add(root);
    this.#turnGroup.add(this.#rollGroup);
    this.#tiltGroup.add(this.#turnGroup);
    this.object.add(this.#tiltGroup);
  }

  /** Places the ship at its copy nearest the camera, so it draws correctly across the join. */
  sync(ship: Ship, cameraX: number, worldWidth: number, dt: number): void {
    this.#time += dt;
    this.object.position.set(nearestImage(ship.x, cameraX, worldWidth), ship.y, 0);
    const tilt = (tuning.ship.viewTilt * Math.PI) / 180;
    this.#tiltGroup.rotation.x = tilt + ship.bank;
    this.#turnGroup.rotation.y = ship.turn * Math.PI;
    this.#rollGroup.rotation.x = ship.turn * Math.PI * 2;

    const t = tuning.ship;
    const flicker = 1 - t.jetFlicker + t.jetFlicker * Math.sin(this.#time * 47) * Math.sin(this.#time * 23);
    const length = t.jetIdleLength + ship.thrustLevel * t.jetThrustLength * flicker;
    this.#jet.scale.set(0.7 + ship.thrustLevel * 0.5, length, 0.7 + ship.thrustLevel * 0.5);
  }
}
