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
  readonly #terrainGeometry: THREE.BufferGeometry;
  readonly #terrain: RepeatedStrip;
  readonly #bracketGeometry: THREE.BufferGeometry;
  readonly #brackets: THREE.LineSegments;
  readonly #shipDot: THREE.Mesh;

  /** How many points the terrain outline has, from one end of the world to the other. */
  static readonly TERRAIN_SAMPLES = 480;

  constructor(worldWidth: number, screenWidth: number, ridge: Ridge, ridgeDepth: number) {
    this.#worldWidth = worldWidth;
    this.#screenWidth = screenWidth;
    this.#ridge = ridge;
    this.#ridgeDepth = ridgeDepth;

    // The geometry is made once. A change of view only moves its points, so nothing builds up.
    this.#terrainGeometry = new THREE.BufferGeometry();
    this.#terrainGeometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((RadarView.TERRAIN_SAMPLES + 1) * 3), 3));
    const terrainMaterial = new THREE.LineBasicMaterial({ color: tuning.colours.radarTerrain });
    this.#terrain = new RepeatedStrip(() => new THREE.Line(this.#terrainGeometry, terrainMaterial), worldWidth);

    this.#bracketGeometry = new THREE.BufferGeometry();
    this.#bracketGeometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12 * 3), 3));
    this.#brackets = new THREE.LineSegments(this.#bracketGeometry, new THREE.LineBasicMaterial({ color: tuning.colours.radarLine }));

    this.#shipDot = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ color: tuning.colours.radarShip }));
    this.#shipDot.position.z = 1;
    this.scene.add(this.#terrain.object, this.#brackets, this.#shipDot);
  }

  /** The brackets' width, in world units: always exactly one screen. */
  get bracketWidth(): number {
    this.#bracketGeometry.computeBoundingBox();
    const box = this.#bracketGeometry.boundingBox;
    return box ? box.max.x - box.min.x : 0;
  }

  /**
   * Fits the radar to the view's height. The terrain outline is drawn at the
   * height the front mountains appear on screen, so the two match by eye.
   */
  setView(viewHeight: number, apparentHeight: (height: number, depth: number) => number): void {
    const half = this.#worldWidth / 2;
    Object.assign(this.camera, { left: -half, right: half, top: viewHeight, bottom: 0 });
    this.camera.updateProjectionMatrix();

    const terrain = this.#terrainGeometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i <= RadarView.TERRAIN_SAMPLES; i++) {
      const x = (i / RadarView.TERRAIN_SAMPLES) * this.#worldWidth;
      terrain.setXYZ(i, x, apparentHeight(ridgeHeightAt(this.#ridge, x), this.#ridgeDepth), 0);
    }
    terrain.needsUpdate = true;
    this.#terrainGeometry.computeBoundingSphere();

    this.#placeBrackets(viewHeight);
  }

  /** The brackets marking the part of the world on screen: exactly one screen wide and the full height. */
  #placeBrackets(viewHeight: number): void {
    const half = this.#screenWidth / 2;
    const arm = this.#screenWidth * 0.06;
    const top = viewHeight * 0.97;
    const bottom = viewHeight * 0.03;
    const segments = [
      [-half + arm, top, -half, top], [-half, top, -half, bottom], [-half, bottom, -half + arm, bottom],
      [half - arm, top, half, top], [half, top, half, bottom], [half, bottom, half - arm, bottom],
    ];
    const points = this.#bracketGeometry.getAttribute('position') as THREE.BufferAttribute;
    segments.forEach(([x1 = 0, y1 = 0, x2 = 0, y2 = 0], i) => {
      points.setXYZ(i * 2, x1, y1, 0);
      points.setXYZ(i * 2 + 1, x2, y2, 0);
    });
    points.needsUpdate = true;
    this.#bracketGeometry.computeBoundingSphere();
  }

  sync(ship: Ship, cameraX: number): void {
    this.camera.position.x = cameraX;
    this.#brackets.position.x = cameraX;
    this.#terrain.follow(cameraX);
    this.#shipDot.position.set(nearestImage(ship.x, cameraX, this.#worldWidth), ship.y, 1);
  }
}
