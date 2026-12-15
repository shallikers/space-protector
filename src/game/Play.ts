/**
 * The game in play: its rules, with no drawing.
 *
 * It owns the ship, the camera, the invaders, the swarm, the men, the laser and
 * the smart bomb, and keeps the score. The shell decides when play starts and stops.
 *
 *   Play
 *   ├── Ship ── reversed ──▶ CameraRig, Laser
 *   ├── Landers, Eggs        (pools)
 *   ├── Swarm                (a pool of darts, flying as a boids flock)
 *   ├── Men
 *   ├── Laser                (a pool of beams)
 *   ├── SmartBomb
 *   └── Score
 */
import { Signal } from '../core/signal';
import type { ActionFrame } from '../input/actions';
import type { KeyLayoutName } from '../input/keyLayouts';
import { tuning } from '../tuning';
import type { Blasts } from './Blasts';
import { CameraRig } from './CameraRig';
import { Egg, Lander, Man, type Random, Swarm, type Target } from './invaders';
import { Laser } from './Laser';
import type { FlightModelName } from './settings';
import { pilotCommand, Ship } from './Ship';
import { rel, type World } from './world';

export type TargetKind = 'lander' | 'egg' | 'dart';

/** The score, the high score and what the console shows. */
export class Score {
  score = 0;
  /** The score as shown, rolling up towards the real score. */
  shown = 0;
  high: number = tuning.game.startingHigh;
  ships: number = tuning.game.ships;
  bombs: number = tuning.smartBombs;
  level = 1;

  reset(): void {
    Object.assign(this, { score: 0, shown: 0, bombs: tuning.smartBombs, ships: tuning.game.ships, level: 1 });
  }

  /** Rolls the shown score towards the real one, and lifts the high score once it is beaten. */
  roll(playing: boolean): void {
    const gap = this.score - this.shown;
    this.shown += Math.sign(gap) * Math.max(1, Math.ceil(Math.abs(gap) * 0.12));
    if (playing && this.shown > this.high) this.high = this.shown;
  }
}

/** The smart bomb: a stick of dynamite thrown into the middle of the view, in slow motion, then a big blast. */
export class SmartBomb {
  active = false;
  /** How far through its flight it is, from 0 to 1. */
  t = 0;
  /** Where it was thrown from, relative to the camera. */
  sx = 0;
  sy = 0;
  /** Emitted with the console bomb's number when one is used, so its fuse burns. */
  readonly used = new Signal<number>();
  /** Emitted when it goes off, for the flash and the radar pulse. */
  readonly detonated = new Signal<void>();
  readonly #pending: Array<{ target: Target; kind: TargetKind; at: number }> = [];

  throw(ship: Ship, world: World, score: Score): void {
    if (this.active || score.bombs <= 0) return;
    score.bombs--;
    this.used.emit(score.bombs);
    this.active = true;
    this.t = 0;
    this.sx = rel(ship.x, world.camX);
    this.sy = ship.y;
    world.timeScale = tuning.bomb.slowMotion;
  }

  /** Moves the bomb on in real time. When it goes off, every target on screen is set to blow, nearest first. */
  update(realDt: number, world: World, blasts: Blasts, targets: ReadonlyArray<{ target: Target; kind: TargetKind }>, kill: (target: Target, kind: TargetKind, bombed: boolean) => void): void {
    if (this.active) {
      this.t += realDt / tuning.bomb.throwTime;
      if (this.t >= 1) {
        this.active = false;
        world.timeScale = 1;
        const cx = world.camX;
        blasts.boom('big', cx, 0, [0xe8402a, 0xffc21f, 0xf2d6b0]);
        blasts.boom('medium', cx - 160, 60);
        blasts.boom('medium', cx + 170, -50);
        this.detonated.emit();
        for (const { target, kind } of targets) {
          if (!target.alive || !world.onScreen(target.hitX)) continue;
          this.#pending.push({ target, kind, at: Math.hypot(rel(target.hitX, cx), target.y) / tuning.bomb.waveSpeed });
        }
      }
    }
    for (let i = this.#pending.length - 1; i >= 0; i--) {
      const p = this.#pending[i];
      if (!p) continue;
      p.at -= realDt;
      if (p.at > 0) continue;
      if (p.target.alive) kill(p.target, p.kind, true);
      this.#pending.splice(i, 1);
    }
  }

  reset(): void {
    this.active = false;
    this.#pending.length = 0;
  }
}

export class Play {
  readonly ship = new Ship();
  readonly camera: CameraRig;
  readonly landers: Lander[];
  readonly eggs: Egg[];
  readonly swarm = new Swarm();
  readonly men: Man[];
  readonly laser: Laser;
  readonly bomb = new SmartBomb();
  readonly score = new Score();
  /** Emitted with the new level number when a level is cleared and the next begins. */
  readonly levelStarted = new Signal<number>();
  readonly #world: World;
  readonly #blasts: Blasts;
  readonly #random: Random;
  #levelPause = 0;

  constructor(world: World, blasts: Blasts, random: Random = Math.random) {
    this.#world = world;
    this.#blasts = blasts;
    this.#random = random;
    this.camera = new CameraRig(this.ship, world);
    this.laser = new Laser(this.ship);
    this.landers = Array.from({ length: tuning.landers.count }, () => new Lander(random));
    this.eggs = Array.from({ length: tuning.eggs.count }, () => new Egg());
    this.men = Man.spread(random);
  }

  /** Every target, with its kind, for the laser and the smart bomb. */
  targets(): Array<{ target: Target; kind: TargetKind; reach: number }> {
    const l = tuning.laser;
    return [
      ...this.swarm.darts.map((target) => ({ target, kind: 'dart' as const, reach: l.hitDarts })),
      ...this.landers.map((target) => ({ target, kind: 'lander' as const, reach: l.hitLanders })),
      ...this.eggs.map((target) => ({ target, kind: 'egg' as const, reach: l.hitEggs })),
    ];
  }

  /** True when every invader, egg and dart is gone. */
  get cleared(): boolean {
    return this.landers.every((l) => !l.alive) && this.eggs.every((e) => !e.alive) && this.swarm.darts.every((d) => !d.alive);
  }

  /** Clears the field, leaving a few landers to hover over the title screen. */
  toHome(): void {
    for (const l of this.landers) l.alive = false;
    for (const e of this.eggs) e.alive = false;
    this.swarm.clear();
    this.laser.clear();
    this.#world.timeScale = 1;
    this.landers.slice(0, tuning.landers.homeCount).forEach((l) => l.spawn(this.#random));
  }

  /** A new game: a fresh score, the ship at the start, and a full field. */
  start(flightModel: FlightModelName): void {
    this.score.reset();
    this.bomb.reset();
    this.laser.clear();
    this.ship.reset(flightModel);
    this.camera.snap();
    this.ship.startFlyIn();
    this.#levelPause = 0;
    this.#spawnField();
  }

  /** One step of play: the pilot's actions, the ship, the camera, and the next level when this one is clear. */
  updatePlay(realDt: number, frame: ActionFrame, flightModel: FlightModelName, keyLayout: KeyLayoutName): void {
    const dt = realDt * this.#world.timeScale;
    const ship = this.ship;
    const flyingIn = ship.flyIn > 0;
    ship.updateFlyIn(realDt);
    const control = !flyingIn && !this.bomb.active;
    ship.update(dt, control ? pilotCommand(frame, ship.facing, keyLayout) : null, flightModel);
    if (control && frame.pressed('fire')) this.fire();
    if (control && frame.pressed('smartBomb')) this.bomb.throw(ship, this.#world, this.score);
    this.camera.update(dt, flightModel);

    if (this.cleared) {
      this.#levelPause += realDt;
      if (this.#levelPause > tuning.game.levelPause) {
        this.#levelPause = 0;
        this.score.level++;
        this.#spawnField();
        this.levelStarted.emit(this.score.level);
      }
    }
  }

  /** Moves everything that lives on regardless of mode: the bomb, the invaders, the swarm, the men and the laser. */
  updateField(realDt: number, playing: boolean): void {
    const dt = realDt * this.#world.timeScale;
    this.bomb.update(realDt, this.#world, this.#blasts, this.targets(), this.kill);
    for (const l of this.landers) if (l.alive) l.update(dt);
    for (const e of this.eggs) if (e.alive) e.update(dt);
    this.swarm.update(dt, playing ? this.ship : null);
    for (const m of this.men) m.update(dt);
    this.laser.update(dt);
  }

  fire(): void {
    for (const { target, kind } of this.laser.fire(this.targets())) this.kill(target, kind, false);
  }

  /** Destroys a target: a blast in its colours, its score, and for an egg, the swarm hatches. A bombed egg does not hatch. */
  readonly kill = (target: Target, kind: TargetKind, bombed: boolean): void => {
    target.alive = false;
    const b = this.#blasts;
    if (kind === 'lander') {
      b.boom('small', target.hitX, target.y, [0x7cff6b, 0x2e7a3a, 0xfff1d6]);
      this.score.score += tuning.landers.score;
    } else if (kind === 'egg') {
      b.boom('medium', target.hitX, target.y, bombed ? [0x8a4fd8, 0xff86c4] : [0x8a4fd8, 0xff86c4, 0xfff1d6]);
      this.score.score += tuning.eggs.score;
      if (!bombed) this.swarm.hatch(target.hitX, target.y, this.#random);
    } else {
      b.boom('small', target.hitX, target.y, [0xff6a9a, 0xffd28a]);
      this.score.score += tuning.darts.score;
    }
  };

  #spawnField(): void {
    for (const l of this.landers) l.spawn(this.#random);
    for (const e of this.eggs) e.spawn(this.#random);
  }
}
