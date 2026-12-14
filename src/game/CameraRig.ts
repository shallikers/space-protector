/**
 * Where the camera looks: its rules, with no drawing.
 *
 * The two cameras from docs/requirements.md section 3.4:
 * - Planetoid: at cruising speed the ship sits 25% in from the back edge, facing
 *   the open screen. With speed it moves forward, up to the middle at top speed.
 *   On reverse, the whole view sweeps across, so the ship ends 25% in from the other side.
 * - Classic: the view scrolls only when the ship nears the edge of the screen.
 *
 * Both work on the same value, the ship's offset from the centre of the view,
 * so switching between them mid-flight does not jump.
 */
import { clamp, type Follower, smoothFollow } from '../core/motion';
import { wrap, wrappedDelta } from '../core/wrap';
import { tuning } from '../tuning';
import type { FlightModelName } from './settings';
import type { Ship } from './Ship';

export class CameraRig {
  /** The world position at the centre of the view. */
  x: number;
  /** The ship's distance from the centre of the view, in world units. */
  readonly #offset: Follower;
  readonly #screenWidth: number;
  readonly #worldWidth: number;

  constructor(ship: Ship, screenWidth: number, worldWidth: number) {
    this.#screenWidth = screenWidth;
    this.#worldWidth = worldWidth;
    this.#offset = { value: CameraRig.planetoidOffset(ship, screenWidth), velocity: 0 };
    this.x = wrap(ship.x - this.#offset.value, worldWidth);
  }

  /** The ship's offset from the centre that the Planetoid camera aims for. */
  static planetoidOffset(ship: Ship, screenWidth: number): number {
    const c = tuning.camera;
    const inFromBack = c.planetoidBackOffset + (c.planetoidTopSpeedOffset - c.planetoidBackOffset) * ship.speedFraction;
    return ship.facing * (inFromBack - 0.5) * screenWidth;
  }

  /** Where the ship is on screen, from 0 at the left edge to 1 at the right. */
  shipScreenPosition(ship: Ship): number {
    return 0.5 + wrappedDelta(this.x, ship.x, this.#worldWidth) / this.#screenWidth;
  }

  update(dt: number, ship: Ship, flightModel: FlightModelName): void {
    const c = tuning.camera;
    if (flightModel === 'planetoid') {
      const target = CameraRig.planetoidOffset(ship, this.#screenWidth);
      // The spring's smooth time is about a third of the time it takes to settle.
      smoothFollow(this.#offset, target, c.planetoidSweepTime / 3, dt);
    } else {
      const limit = (0.5 - c.classicEdgeMargin) * this.#screenWidth;
      this.#offset.value = clamp(wrappedDelta(this.x, ship.x, this.#worldWidth), -limit, limit);
      this.#offset.velocity = 0;
    }
    this.x = wrap(ship.x - this.#offset.value, this.#worldWidth);
  }
}
