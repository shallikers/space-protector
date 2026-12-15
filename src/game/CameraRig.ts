/**
 * Where the camera looks: its rules, with no drawing.
 *
 * - Planetoid camera: the ship sits further back at cruise and comes forward
 *   with speed. On a turn, the view sweeps across on the same curve as the
 *   ship's turn, so both finish together.
 * - Classic camera: the view scrolls only when the ship nears an edge.
 *
 * It works on the ship's offset from the centre of the view.
 */
import { tuning } from '../tuning';
import type { FlightModelName } from './settings';
import { Ship } from './Ship';
import { rel, VW, type World, wrapX } from './world';

export class CameraRig {
  /** The ship's offset from the centre of the view, and where it was when the last turn began. */
  offset = 0;
  #from = 0;
  readonly #ship: Ship;
  readonly #world: World;

  constructor(ship: Ship, world: World) {
    this.#ship = ship;
    this.#world = world;
    ship.reversed.connect(() => {
      this.#from = this.offset;
    });
  }

  /** The offset the Planetoid camera aims for at the ship's speed. */
  wanted(): number {
    const s = tuning.ship;
    const c = tuning.camera;
    const fraction = Math.min(1, Math.max(0, (this.#ship.speed - s.cruise) / (s.maxSpeed - s.cruise)));
    const back = c.backAtCruise + (c.backAtMax - c.backAtCruise) * fraction;
    return -this.#ship.facing * (VW / 2 - VW * back);
  }

  /** Jumps straight to the right place, as at the start of a game. */
  snap(): void {
    this.offset = this.wanted();
    this.#world.camX = wrapX(this.#ship.x - this.offset);
  }

  /** Where the ship is on screen, from 0 at the left edge to 1 at the right. */
  shipScreenPosition(): number {
    return 0.5 + rel(this.#ship.x, this.#world.camX) / VW;
  }

  update(dt: number, flightModel: FlightModelName): void {
    const ship = this.#ship;
    const world = this.#world;
    if (flightModel === 'planetoid') {
      if (ship.turnT < 1) this.offset = this.#from + (this.wanted() - this.#from) * Ship.turnEase(ship.turnT);
      else this.offset += (this.wanted() - this.offset) * Math.min(1, tuning.camera.sweep * dt);
      world.camX = wrapX(ship.x - this.offset);
    } else {
      const sx = rel(ship.x, world.camX);
      const edge = VW / 2 - tuning.classic.edge;
      if (sx > edge) world.camX = wrapX(world.camX + (sx - edge));
      else if (sx < -edge) world.camX = wrapX(world.camX + (sx + edge));
      this.offset = rel(ship.x, world.camX);
    }
  }
}
