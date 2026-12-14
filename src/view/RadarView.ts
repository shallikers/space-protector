/**
 * The radar: the whole five-screen world, at the same scale as the main view.
 *
 * It is a flat map, drawn with its own camera. The radar stays centred on the
 * view, so the brackets marking the part of the world on screen are always in
 * the middle, and the world wraps round at its ends with no seam.
 *
 * - The terrain outline runs along the bottom, matching the front row of mountains.
 * - The player's ship is a white dot.
 * - Invaders and men get their own coloured dots later.
 */
import * as THREE from 'three';
import { nearestImage } from '../core/wrap';
import { type Ridge, ridgeHeightAt } from '../game/terrain';
import type { Ship } from '../game/Ship';
import { tuning } from '../tuning';
import { RepeatedStrip } from './repeat';

export class RadarView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, 0, -10, 10);
  readonly #worldWidth: number;
  readonly #screenWidth: number;
  readonly #ridge: Ridge;
  readonly #ridgeDepth: number;
  #terrain: RepeatedStrip | null = null;
  readonly #brackets = new THREE.Group();
  readonly #shipDot: THREE.Mesh;

  constructor(worldWidth: number, screenWidth: number, ridge: Ridge, ridgeDepth: number) {
    this.#worldWidth = worldWidth;
    this.#screenWidth = screenWidth;
    this.#ridge = ridge;
    this.#ridgeDepth = ridgeDepth;
    this.#shipDot = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ color: tuning.colours.radarShip }));
    this.#shipDot.position.z = 1;
    this.scene.add(this.#brackets, this.#shipDot);
  }

  /**
   * Fits the radar to the view's height. The terrain outline is drawn at the
   * height the front mountains appear on screen, so the two match by eye.
   */
  setView(viewHeight: number, apparentHeight: (height: number, depth: number) => number): void {
    const half = this.#worldWidth / 2;
    Object.assign(this.camera, { left: -half, right: half, top: viewHeight, bottom: 0 });
    this.camera.updateProjectionMatrix();

    if (this.#terrain) this.scene.remove(this.#terrain.object);
    const samples = 480;
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= samples; i++) {
      const x = (i / samples) * this.#worldWidth;
      points.push(new THREE.Vector3(x, apparentHeight(ridgeHeightAt(this.#ridge, x), this.#ridgeDepth), 0));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color: tuning.colours.radarTerrain });
    this.#terrain = new RepeatedStrip(() => new THREE.Line(geometry, material), this.#worldWidth);
    this.scene.add(this.#terrain.object);

    this.#buildBrackets(viewHeight);
  }

  /** The brackets marking the part of the world on screen: exactly one screen wide and the full height. */
  #buildBrackets(viewHeight: number): void {
    this.#brackets.clear();
    const half = this.#screenWidth / 2;
    const arm = this.#screenWidth * 0.06;
    const top = viewHeight * 0.97;
    const bottom = viewHeight * 0.03;
    const segments = [
      [-half + arm, top, -half, top], [-half, top, -half, bottom], [-half, bottom, -half + arm, bottom],
      [half - arm, top, half, top], [half, top, half, bottom], [half, bottom, half - arm, bottom],
    ];
    const geometry = new THREE.BufferGeometry().setFromPoints(
      segments.flatMap(([x1, y1, x2, y2]) => [new THREE.Vector3(x1, y1, 0), new THREE.Vector3(x2, y2, 0)]),
    );
    this.#brackets.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: tuning.colours.radarLine })));
  }

  sync(ship: Ship, cameraX: number): void {
    this.camera.position.x = cameraX;
    this.#brackets.position.x = cameraX;
    this.#terrain?.follow(cameraX);
    this.#shipDot.position.set(nearestImage(ship.x, cameraX, this.#worldWidth), ship.y, 1);
  }
}
