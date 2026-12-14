/**
 * The player's ship: its rules, with no drawing.
 *
 * It follows one of the two flight models in docs/requirements.md section 5.2:
 * - Planetoid: the ship always drifts forward slowly, and thrust builds speed up to quite fast.
 * - Classic: no drift. The ship moves only under thrust.
 *
 * ShipView reads this state and draws it.
 */
import { clamp, ease, moveTowards } from '../core/motion';
import { wrap } from '../core/wrap';
import type { ActionFrame } from '../input/actions';
import { tuning } from '../tuning';
import type { FlightModelName } from './settings';

/** What the pilot asks the ship to do this frame, worked out from the actions. */
export interface PilotCommand {
  /** +1 to climb, -1 to dive, 0 to hold height. */
  climb: number;
  /** True while the thrust action is held. */
  thrust: boolean;
  /** True on the frame the reverse action is pressed. */
  reverse: boolean;
  /** The direction just pressed: -1 left, +1 right, 0 none. */
  directionPressed: number;
  /** The direction held: -1 left, +1 right, 0 none. */
  directionHeld: number;
}

/** Turns this frame's actions into a pilot command. */
export function pilotCommand(frame: ActionFrame): PilotCommand {
  const axis = (minus: boolean, plus: boolean): number => (plus ? 1 : 0) - (minus ? 1 : 0);
  return {
    climb: axis(frame.held('down'), frame.held('up')),
    thrust: frame.held('thrust'),
    reverse: frame.pressed('reverse'),
    directionPressed: axis(frame.pressed('left'), frame.pressed('right')),
    directionHeld: axis(frame.held('left'), frame.held('right')),
  };
}

/** The heights the ship may fly between. */
export interface FlightBounds {
  minY: number;
  maxY: number;
}

export class Ship {
  /** Position in the world. x wraps round the world; y is height above the ground line. */
  x: number;
  y: number;
  /** Speed along the world, signed: positive is to the right. */
  vx = 0;
  vy = 0;
  /** The way the ship is facing, or turning to face: +1 right, -1 left. */
  facing: 1 | -1 = 1;
  /** How far through the turn the ship is: 0 is facing right, 1 is facing left. */
  turn = 0;
  /** How far the ship is banked, in radians. */
  bank = 0;
  /** How hard the jets are firing, from 0 to 1. */
  thrustLevel = 0;
  /** True while thrust is on this frame. */
  thrusting = false;

  readonly #worldWidth: number;
  /** The speed the ship settles to with no thrust: the cruise speed, or 0 in Classic flight. */
  #idleSpeed: number = tuning.ship.cruiseSpeed;

  constructor(x: number, y: number, worldWidth: number) {
    this.x = x;
    this.y = y;
    this.#worldWidth = worldWidth;
  }

  /** Forward speed from 0 at cruise (or rest) to 1 at top speed. Used by the Planetoid camera. */
  get speedFraction(): number {
    const forward = this.vx * this.facing;
    return clamp((forward - this.#idleSpeed) / (tuning.ship.topSpeed - this.#idleSpeed), 0, 1);
  }

  update(dt: number, command: PilotCommand, flightModel: FlightModelName, bounds: FlightBounds): void {
    const t = tuning.ship;

    // Reversing. Pressing reverse, or the direction behind the ship, turns it round.
    // Reversing again mid-roll is allowed: the roll simply runs back from where it is.
    // If both come in the same frame, the reverse wins, so the two do not cancel out.
    if (command.reverse) this.facing = this.facing === 1 ? -1 : 1;
    else if (command.directionPressed !== 0 && command.directionPressed !== this.facing) {
      this.facing = command.directionPressed > 0 ? 1 : -1;
    }
    this.turn = moveTowards(this.turn, this.facing === 1 ? 0 : 1, dt / t.rollTime);

    // Thrust: the thrust action, or holding the direction the ship faces.
    this.thrusting = command.thrust || (command.directionHeld !== 0 && command.directionHeld === this.facing);
    this.#idleSpeed = flightModel === 'planetoid' ? t.cruiseSpeed : 0;
    const targetVx = this.facing * (this.thrusting ? t.topSpeed : this.#idleSpeed);
    const rate = this.thrusting ? t.thrustAcceleration : t.drag;
    this.vx = moveTowards(this.vx, targetVx, rate * dt);
    this.x = wrap(this.x + this.vx * dt, this.#worldWidth);

    // Climbing and diving, kept between the ground and the top of the view.
    this.vy = moveTowards(this.vy, command.climb * t.climbSpeed, t.climbAcceleration * dt);
    this.y += this.vy * dt;
    if (this.y <= bounds.minY || this.y >= bounds.maxY) {
      this.y = clamp(this.y, bounds.minY, bounds.maxY);
      this.vy = 0;
    }

    // The bank eases in when climbing or diving, and back to level otherwise.
    const bankTarget = (this.vy / t.climbSpeed) * (t.bankAngle * Math.PI) / 180;
    this.bank = ease(this.bank, bankTarget, t.bankEase, dt);
    this.thrustLevel = ease(this.thrustLevel, this.thrusting ? 1 : 0, t.jetEase, dt);
  }
}
