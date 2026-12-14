/**
 * The main window: the 3D scene seen through the windscreen.
 *
 * The scene tree, back to front: sky, starfield, mountain rows, ground, ship.
 * One angled light lights the mountains and the ship, so they sit in the same world.
 *
 * The camera's width at the play plane is always one screen of the world.
 * Its height follows the windscreen's shape, so a taller windscreen shows more sky.
 */
import * as THREE from 'three';
import { tuning } from '../tuning';

export class MainView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(tuning.camera.fieldOfView, 16 / 9, 0.5, 400);
  /** The height of the view at the play plane, in world units. */
  viewHeight = 1;
  /** The camera's distance from the play plane. */
  distance = 1;

  constructor(...layers: THREE.Object3D[]) {
    const l = tuning.light;
    const sun = new THREE.DirectionalLight(l.colour, l.intensity);
    sun.position.set(...l.direction);
    this.scene.add(new THREE.AmbientLight(l.ambientColour, l.ambientIntensity), sun);
    this.scene.add(...layers);
  }

  /** Sets the camera to fit a windscreen of the given shape. */
  setAspect(aspect: number): void {
    const screenWidth = tuning.world.screenWidth;
    this.viewHeight = screenWidth / aspect;
    this.distance = this.viewHeight / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Moves the camera to look at the given point along the world. */
  follow(cameraX: number): void {
    this.camera.position.set(cameraX, this.viewHeight / 2, this.distance);
  }

  /** Where a point at a given height and depth appears, as a height on the play plane. */
  apparentHeight(height: number, depth: number): number {
    const middle = this.viewHeight / 2;
    return middle + ((height - middle) * this.distance) / (this.distance - depth);
  }
}
