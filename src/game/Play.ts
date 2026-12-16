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
 *   ├── Men                  (parachute in at each level, then walk and wave)
 *   ├── Missiles             (a pool, fired by the landers)
 *   ├── Abductions           (landers taking men; the ship catching and setting them down)
 *   ├── Laser                (a pool of beams)
 *   ├── SmartBomb
 *   └── Score
 *
 * Danger: an invader that touches the ship destroys it, and is destroyed too.
 * Time slows for a moment, then the next ship flies in with a short shield.
 * After the last ship, `gameOver` tells the shell.
 */
import { Signal } from '../core/signal';
import type { ActionFrame } from '../input/actions';
import type { KeyLayoutName } from '../input/keyLayouts';
import { tuning } from '../tuning';
import { Abductions } from './Abductions';
import type { Blasts } from './Blasts';
import { CameraRig } from './CameraRig';
import { Egg, Lander, type Random, steerLanders, Swarm, type Target } from './invaders';
import { Man } from './men';
import { Laser } from './Laser';
import { Missiles } from './Missiles';
import type { FlightModelName } from './settings';
import { pilotCommand, Ship } from './Ship';
import { rel, type World } from './world';

export type TargetKind = 'lander' | 'egg' | 'dart' | 'man';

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

  /** A new biome brings one more ship and one more smart bomb, up to the limits. Points never do. */
  gainBiome(): void {
    this.ships = Math.min(tuning.game.maxShips, this.ships + 1);
    this.bombs = Math.min(tuning.game.maxBombs, this.bombs + 1);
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
  readonly missiles = new Missiles();
  readonly abductions: Abductions;
  readonly bomb = new SmartBomb();
  readonly score = new Score();
  /** Emitted with the new level number when a level is cleared and the next begins. */
  readonly levelStarted = new Signal<number>();
  /** Emitted with the place the ship was lost, for the wreck, the flash and the radar. */
  readonly shipLost = new Signal<{ x: number; y: number }>();
  /** Emitted once, when the last ship is lost and its wreck has settled. */
  readonly gameOver = new Signal<void>();
  readonly #world: World;
  readonly #blasts: Blasts;
  readonly #random: Random;
  #levelPause = 0;
  /** Real time since the ship was lost, and how long the slow motion has left. */
  #down = 0;
  #slow = 0;
  #over = false;
  /** What the landers steer round, besides each other. */
  readonly #obstacles: ReadonlyArray<ReadonlyArray<Target>>;
  /** Everything that can touch the ship: each pool, its kind and how far it reaches. */
  readonly #dangers: ReadonlyArray<readonly [ReadonlyArray<Target>, TargetKind, number]>;

  constructor(world: World, blasts: Blasts, random: Random = Math.random) {
    this.#world = world;
    this.#blasts = blasts;
    this.#random = random;
    this.camera = new CameraRig(this.ship, world);
    this.laser = new Laser(this.ship);
    this.landers = Array.from({ length: tuning.landers.count }, () => new Lander());
    this.eggs = Array.from({ length: tuning.eggs.count }, () => new Egg());
    this.men = Man.make(random);
    this.abductions = new Abductions(random);
    this.abductions.points.connect((n) => {
      this.score.score += n;
    });
    // A lander that escapes with its man eats him and becomes a mutant.
    this.abductions.escaped.connect((l) => {
      blasts.boom('small', l.xd, l.y + 10, [0xb45cff, 0xffe08a]);
      l.mutate();
    });
    this.#obstacles = [this.eggs, this.swarm.darts];
    const d = tuning.danger;
    this.#dangers = [
      [this.landers, 'lander', d.reachLander],
      [this.eggs, 'egg', d.reachEgg],
      [this.swarm.darts, 'dart', d.reachDart],
    ];
  }

  /** What the laser can hit: every target, and the men too. Smart bombs never harm men. */
  laserTargets(): Array<{ target: Target; kind: TargetKind; reach: number }> {
    return [...this.targets(), ...this.men.map((target) => ({ target, kind: 'man' as const, reach: tuning.laser.hitMen }))];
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
    this.missiles.clear();
    this.laser.clear();
    this.abductions.reset();
    this.#world.timeScale = 1;
    Man.places(this.men.length, this.#random).forEach((x, i) => this.men[i]?.stand(x, this.#random));
    this.landers.slice(0, tuning.landers.homeCount).forEach((l) => l.spawn(this.#random));
  }

  /** A new game: a fresh score, the ship at the start, and a full field. */
  start(flightModel: FlightModelName): void {
    this.score.reset();
    this.bomb.reset();
    this.laser.clear();
    this.missiles.clear();
    this.ship.reset(flightModel);
    this.camera.snap();
    this.ship.startFlyIn();
    this.#levelPause = 0;
    this.#down = 0;
    this.#slow = 0;
    this.#over = false;
    this.#world.timeScale = 1;
    this.abductions.reset();
    this.#spawnField();
    // A new game brings every man back.
    Man.places(this.men.length, this.#random).forEach((x, i) => this.men[i]?.stand(x, this.#random));
    Man.dropAll(this.men, this.#random);
  }

  /** One step of play: the pilot's actions, the ship, the camera, danger, and the next level when this one is clear. */
  updatePlay(realDt: number, frame: ActionFrame, flightModel: FlightModelName, keyLayout: KeyLayoutName): void {
    const dt = realDt * this.#world.timeScale;
    const ship = this.ship;
    this.#updateSlowMotion(realDt);
    if (!ship.alive) {
      this.#updateLost(realDt);
      this.camera.update(dt, flightModel);
      return;
    }
    const flyingIn = ship.flyIn > 0;
    ship.updateFlyIn(realDt);
    const control = !flyingIn && !this.bomb.active;
    ship.update(dt, control ? pilotCommand(frame, ship.facing, keyLayout) : null, flightModel);
    if (control && frame.pressed('fire')) this.fire();
    if (control && frame.pressed('smartBomb')) this.bomb.throw(ship, this.#world, this.score);
    this.camera.update(dt, flightModel);
    this.checkHits();

    if (ship.alive && this.cleared) {
      this.#levelPause += realDt;
      if (this.#levelPause > tuning.game.levelPause) {
        this.#levelPause = 0;
        this.score.level++;
        if ((this.score.level - 1) % tuning.game.levelsPerTheme === 0) this.score.gainBiome();
        this.#spawnField();
        Man.dropAll(this.men, this.#random);
        this.levelStarted.emit(this.score.level);
      }
    }
  }

  /** The invader touching the ship, if any. The ship's hit box is an oval, widened by each invader's reach. */
  touching(): { target: Target; kind: TargetKind } | null {
    const ship = this.ship, d = tuning.danger;
    for (const [targets, kind, reach] of this.#dangers) {
      for (const target of targets) {
        if (!target.alive) continue;
        const dx = rel(target.hitX, ship.x) / (d.shipHalfLength + reach);
        const dy = (target.y - ship.y) / (d.shipHalfHeight + reach);
        if (dx * dx + dy * dy < 1) return { target, kind };
      }
    }
    return null;
  }

  /** Destroys the ship and the invader it touches, unless the shield is up. */
  checkHits(): void {
    const ship = this.ship;
    if (!ship.alive || ship.shield > 0) return;
    const hit = this.touching();
    if (hit) {
      // A rammed egg is destroyed before it can hatch.
      this.kill(hit.target, hit.kind, true);
      this.loseShip();
      return;
    }
    const missile = this.missiles.touching(ship);
    if (missile) {
      missile.alive = false;
      this.loseShip();
    }
  }

  /** The ship is lost: it breaks apart, time slows, and one ship comes off the count. */
  loseShip(): void {
    const ship = this.ship;
    if (!ship.alive) return;
    ship.alive = false;
    ship.thrusting = false;
    this.score.ships = Math.max(0, this.score.ships - 1);
    this.#down = 0;
    this.#slow = tuning.danger.slowTime;
    this.#blasts.boom('big', ship.x, ship.y, [0xd6dbe6, 0xffc21f, 0xff4fa8]);
    this.abductions.shipLost(this.men);
    this.shipLost.emit({ x: ship.x, y: ship.y });
  }

  /** While the ship is lost: wait, then fly in the next ship, or end the game after the last. */
  #updateLost(realDt: number): void {
    this.#down += realDt;
    if (this.#down < tuning.danger.nextShipDelay) return;
    if (this.score.ships > 0) {
      this.ship.respawn();
      this.camera.snap();
      this.ship.startFlyIn();
    } else if (!this.#over) {
      this.#over = true;
      this.gameOver.emit();
    }
  }

  /** The slow motion after a loss. The smart bomb's own slow motion wins while it flies. */
  #updateSlowMotion(realDt: number): void {
    if (this.#slow <= 0) return;
    this.#slow = Math.max(0, this.#slow - realDt);
    if (!this.bomb.active) this.#world.timeScale = this.#slow > 0 ? tuning.danger.slowMotion : 1;
  }

  /** Moves everything that lives on regardless of mode: the bomb, the invaders, the swarm, the men and the laser. */
  updateField(realDt: number, playing: boolean): void {
    const dt = realDt * this.#world.timeScale;
    this.bomb.update(realDt, this.#world, this.#blasts, this.targets(), this.kill);
    steerLanders(this.landers, this.#obstacles, dt, this.#random);
    const prey = playing && this.ship.alive ? this.ship : null;
    for (const l of this.landers) if (l.alive && l.mutant) l.hunt(dt, prey, this.#random);
    for (const e of this.eggs) if (e.alive) e.update(dt);
    this.swarm.update(dt, playing && this.ship.alive ? this.ship : null);
    this.missiles.update(dt, this.landers, playing ? this.ship : null, this.#world, this.#random);
    const ship = playing ? this.ship : null;
    // On the title screen the landers hunt as at the first level.
    this.abductions.update(dt, this.landers, this.men, ship, playing ? this.score.level : 1);
    for (const m of this.men) {
      if (m.update(dt, ship, this.#random, realDt) === 'died') this.#manDies(m);
    }
    this.laser.update(dt);
  }

  fire(): void {
    for (const { target, kind } of this.laser.fire(this.laserTargets())) this.kill(target, kind, false);
  }

  /** Destroys a target: a blast in its colours, its score, and for an egg, the swarm hatches. A bombed egg does not hatch. */
  readonly kill = (target: Target, kind: TargetKind, bombed: boolean): void => {
    if (kind === 'man') {
      (target as Man).die();
      this.#manDies(target as Man);
      return;
    }
    target.alive = false;
    const b = this.#blasts;
    if (kind === 'lander' && (target as Lander).mutant) {
      b.boom('small', target.hitX, target.y, [0xb45cff, 0xff3a6a, 0xfff1d6]);
      this.score.score += tuning.mutants.score;
    } else if (kind === 'lander') {
      b.boom('small', target.hitX, target.y, [0x7cff6b, 0x2e7a3a, 0xfff1d6]);
      this.score.score += tuning.landers.score;
      // The man it was carrying falls.
      this.abductions.release(target as Lander);
    } else if (kind === 'egg') {
      b.boom('medium', target.hitX, target.y, bombed ? [0x8a4fd8, 0xff86c4] : [0x8a4fd8, 0xff86c4, 0xfff1d6]);
      this.score.score += tuning.eggs.score;
      if (!bombed) this.swarm.hatch(target.hitX, target.y, this.#random);
    } else {
      b.boom('small', target.hitX, target.y, [0xff6a9a, 0xffd28a]);
      this.score.score += tuning.darts.score;
    }
  };

  /** A man has died: a small burst in his colours. */
  #manDies(man: Man): void {
    this.#blasts.boom('small', man.x, man.hitY, [0xffe08a, 0xb8964a]);
  }

  #spawnField(): void {
    for (const l of this.landers) {
      l.spawn(this.#random);
      this.missiles.arm(l, this.#random);
    }
    for (const e of this.eggs) e.spawn(this.#random);
  }
}
