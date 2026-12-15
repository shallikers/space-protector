/**
 * The player's ship: its rules, with no drawing.
 *
 * It follows one of the two flight models, as in the version 5 demo:
 * - Planetoid: the ship never drops below a cruise speed, and thrust builds speed up to quite fast.
 * - Classic: no cruise. The ship moves only under thrust, and slows to a stop.
 *
 * Reversing is a quick turn with a bank, not a barrel roll. The camera sweeps
 * across on the same curve, so both finish together.
 */
import { Signal } from '../core/signal';
import type { ActionFrame } from '../input/actions';
import type { KeyLayoutName } from '../input/keyLayouts';
import { tuning } from '../tuning';
import type { FlightModelName } from './settings';
import { GROUND_Y, VH, WORLD, wrapX } from './world';

/** What the pilot asks the ship to do this frame, worked out from the actions. */
export interface PilotCommand {
  /** +1 to climb, -1 to dive, 0 to hold height. */
  climb: number;
  /** True while thrusting. */
  thrust: boolean;
  /** True on the frame the ship should turn round. */
  reverse: boolean;
}

/** Turns this frame's actions into a pilot command, for the ship facing the given way. */
export function pilotCommand(frame: ActionFrame, facing: 1 | -1, layout: KeyLayoutName): PilotCommand {
  const climb = (frame.held('up') ? 1 : 0) - (frame.held('down') ? 1 : 0);
  let reverse = frame.pressed('reverse');
  let thrust = frame.held('thrust');
  const left = frame.held('left');
  const right = frame.held('right');
  if (left || right) {
    const direction = right ? 1 : -1;
    // Pressing the way behind the ship turns it round.
    if (direction !== facing && (frame.pressed('left') || frame.pressed('right'))) reverse = true;
    // With the arrow keys, holding the way the ship faces is the thrust.
    if (direction === facing && layout === 'arrows') thrust = true;
  }
  return { climb, thrust, reverse };
}

/** A smooth step from 0 to 1: slow at both ends. */
const smoothStep = (u: number): number => u * u * (3 - 2 * u);

export class Ship {
  x = 0;
  y = 0;
  vy = 0;
  /** Speed along the way the ship faces. Never negative. */
  speed: number = tuning.ship.cruise;
  facing: 1 | -1 = 1;
  /** Its speed along the world, signed by the way it faces. */
  get vx(): number {
    return this.facing * this.speed;
  }
  /** The ship's turn about the vertical: 0 facing right, π facing left. */
  yaw = 0;
  /** How far through a turn the ship is, from 0 to 1. 1 means not turning. */
  turnT = 1;
  /** How far the ship is banked, in radians, including the extra bank mid-turn. */
  bank = 0;
  thrusting = false;
  /** False from the moment the ship is lost until the next one flies in. */
  alive = true;
  /** How long the shield has left. Nothing can hurt the ship while it lasts. */
  shield = 0;
  /** How long the fly-in at the start of a game has left. */
  flyIn = 0;
  /** How long the jet flame is, for the view. */
  flame: number = tuning.ship.flameBase;
  /** Emitted when the ship turns round, so the camera and the laser can follow. */
  readonly reversed = new Signal<void>();

  #yawFrom = 0;
  #climbBank = 0;
  #flightModel: FlightModelName = 'planetoid';

  /** Puts the ship at the start of a game. */
  reset(flightModel: FlightModelName): void {
    const s = tuning.ship;
    this.#flightModel = flightModel;
    this.x = WORLD * s.startX;
    this.y = s.startY;
    this.vy = 0;
    this.speed = flightModel === 'planetoid' ? s.cruise : 0;
    this.facing = 1;
    this.yaw = 0;
    this.turnT = 1;
    this.bank = 0;
    this.#climbBank = 0;
    this.alive = true;
  }

  /** The next ship, after one is lost: it flies in where the last one was, facing the same way. */
  respawn(): void {
    const s = tuning.ship;
    this.alive = true;
    this.y = s.startY;
    this.vy = 0;
    this.speed = this.#flightModel === 'planetoid' ? s.cruise : 0;
    this.yaw = this.facing > 0 ? 0 : Math.PI;
    this.turnT = 1;
    this.bank = 0;
    this.#climbBank = 0;
  }

  /** The top speed for a flight model. */
  static maxSpeed(flightModel: FlightModelName): number {
    return flightModel === 'planetoid' ? tuning.ship.maxSpeed : tuning.classic.maxSpeed;
  }

  /** Turns the ship round. The speed drops, so the turn stays tight. */
  reverse(): void {
    const s = tuning.ship;
    this.#yawFrom = this.yaw;
    this.facing = this.facing === 1 ? -1 : 1;
    this.turnT = 0;
    this.speed = this.#flightModel === 'planetoid' ? Math.max(s.cruise, this.speed * s.reverseKeepPlanetoid) : this.speed * s.reverseKeepClassic;
    this.reversed.emit();
  }

  /** Moves the ship on by one step. With no command, it flies on without control, as during the fly-in. */
  update(dt: number, command: PilotCommand | null, flightModel: FlightModelName): void {
    const s = tuning.ship;
    this.#flightModel = flightModel;
    const planetoid = flightModel === 'planetoid';
    if (command?.reverse) this.reverse();
    const thrust = command?.thrust ?? false;
    const climb = command?.climb ?? 0;

    const max = Ship.maxSpeed(flightModel);
    const acceleration = planetoid ? s.acceleration : tuning.classic.acceleration;
    const drag = planetoid ? s.drag : tuning.classic.drag;
    const floor = planetoid ? s.cruise : 0;
    this.speed = thrust ? Math.min(max, this.speed + acceleration * dt) : Math.max(floor, this.speed - drag * dt);
    this.vy += (climb * s.climb - this.vy) * Math.min(1, s.climbEase * dt);
    this.x = wrapX(this.x + this.facing * this.speed * dt);
    this.y = Math.max(GROUND_Y + s.minHeight, Math.min(VH / 2 - s.topGap, this.y + this.vy * dt));
    this.thrusting = thrust;

    // The quick turn: the yaw eases round to the new heading.
    const target = this.facing > 0 ? 0 : Math.PI;
    if (this.turnT < 1) {
      this.turnT = Math.min(1, this.turnT + dt / s.turnTime);
      this.yaw = this.#yawFrom + (target - this.#yawFrom) * smoothStep(this.turnT);
    } else this.yaw = target;
    this.#climbBank += ((this.vy / s.climb) * s.bank - this.#climbBank) * Math.min(1, s.bankEase * dt);
    const turnBank = this.turnT < 1 ? Math.sin(this.turnT * Math.PI) * s.turnBank : 0;
    this.bank = this.#climbBank + turnBank;
    this.flame = s.flameBase + s.flameSpeed * (this.speed / max) + (thrust ? s.flameThrust : 0);
  }

  /** Starts the fly-in: the ship comes in fast, then the player takes over. */
  startFlyIn(): void {
    this.flyIn = tuning.ship.flyInTime;
    this.shield = tuning.ship.flyInTime + tuning.danger.shieldTime;
  }

  /** Counts down the fly-in, holding the ship's speed high while it lasts. Returns true while it runs. */
  updateFlyIn(realDt: number): boolean {
    this.shield = Math.max(0, this.shield - realDt);
    if (this.flyIn <= 0) return false;
    const s = tuning.ship;
    this.flyIn -= realDt;
    this.speed = s.maxSpeed * s.flyInSpeed * Math.max(0, this.flyIn) + s.cruise;
    return true;
  }

  /** The way the turn is eased, shared with the camera so the sweep matches. */
  static turnEase = smoothStep;
}
