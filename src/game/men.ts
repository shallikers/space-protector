/**
 * The men: their rules, with no drawing.
 *
 * At the start of every level the men parachute in. Each falls fast at first,
 * then his parachute opens and he floats down the last part. On landing his
 * knees bend and the parachute crumples. On the ground he walks slowly, turns
 * round now and then, and waves when the ship flies past.
 */
import { tuning } from '../tuning';
import type { Random } from './invaders';
import { GROUND_Y, rel, VH, WORLD, wrapX } from './world';

export type ManState = 'dropping' | 'landing' | 'walking';

export class Man {
  x = 0;
  /** The height of his feet. On the ground, this is the ground line. */
  y = GROUND_Y;
  state: ManState = 'walking';
  /** Time in this state. */
  t = 0;
  /** Time since he landed, for the parachute crumpling. Large when there is no parachute to show. */
  landed = 99;
  /** The way he walks: 1 to the right, -1 to the left. */
  facing: 1 | -1 = 1;
  /** A running clock for his own gentle movements, started at a random point. */
  phase = 0;
  /** How long his wave has left. */
  wave = 0;
  #turnIn = 0;
  /** True while the ship is close, so he waves once per pass. */
  #sawShip = false;

  /** Stands him on the ground at a place, walking. */
  stand(x: number, random: Random): void {
    this.x = wrapX(x);
    this.y = GROUND_Y;
    this.state = 'walking';
    this.t = 0;
    this.landed = 99;
    this.facing = random() < 0.5 ? -1 : 1;
    this.phase = random() * 10;
    this.wave = 0;
    this.#turnIn = this.#nextTurn(random);
  }

  /** Starts him falling from a height above the top of the view. */
  drop(x: number, height: number, random: Random): void {
    this.stand(x, random);
    this.state = 'dropping';
    this.y = height;
  }

  /** How far open his parachute is, from 0 (packed) to 1 (fully open). */
  get chute(): number {
    if (this.state !== 'dropping') return 1;
    const m = tuning.men;
    const openAt = GROUND_Y + m.openHeight;
    if (this.y > openAt) return 0;
    return Math.min(1, (openAt - this.y) / (m.floatSpeed * m.chuteOpenTime));
  }

  /**
   * Moves him on. The drop runs on real time, `realDt`, so slow motion from a
   * smart bomb or a lost ship never keeps him in the air after the message has gone.
   */
  update(dt: number, ship: { x: number; alive: boolean } | null, random: Random, realDt = dt): void {
    const m = tuning.men;
    this.t += dt;
    this.phase += dt;
    this.landed += dt;
    this.wave = Math.max(0, this.wave - dt);
    if (this.state === 'dropping') {
      // Free fall until the parachute opens, then a slow float down.
      const openAt = GROUND_Y + m.openHeight;
      this.y -= (this.y > openAt ? m.fallSpeed : m.floatSpeed) * realDt;
      if (this.y <= GROUND_Y) {
        this.y = GROUND_Y;
        this.state = 'landing';
        this.t = 0;
        this.landed = 0;
      }
      return;
    }
    if (this.state === 'landing') {
      if (this.t >= m.landTime) {
        this.state = 'walking';
        this.t = 0;
      }
      return;
    }
    // Walking, but he stops to wave.
    if (this.wave <= 0) this.x = wrapX(this.x + this.facing * m.walkSpeed * dt);
    this.#turnIn -= dt;
    if (this.#turnIn <= 0) {
      this.facing = this.facing === 1 ? -1 : 1;
      this.#turnIn = this.#nextTurn(random);
    }
    const near = ship !== null && ship.alive && Math.abs(rel(ship.x, this.x)) < m.waveReach;
    if (near && !this.#sawShip) this.wave = m.waveTime;
    this.#sawShip = near;
  }

  #nextTurn(random: Random): number {
    return tuning.men.turnMin + random() * tuning.men.turnExtra;
  }

  /** The places the men stand, spread evenly round the world with a little jitter. */
  static places(count: number, random: Random): number[] {
    const m = tuning.men;
    return Array.from({ length: count }, (_, i) => wrapX((i + 0.5) * (WORLD / count) + (random() - 0.5) * m.jitter));
  }

  /** A fresh set of men, standing. */
  static make(random: Random): Man[] {
    return Man.places(tuning.men.count, random).map((x) => {
      const man = new Man();
      man.stand(x, random);
      return man;
    });
  }

  /** Drops every man in from above the view, at new places round the world, a little apart in height. */
  static dropAll(men: readonly Man[], random: Random): void {
    const m = tuning.men;
    const places = Man.places(men.length, random);
    men.forEach((man, i) => man.drop(places[i] ?? 0, VH / 2 + m.dropFrom + random() * m.dropSpread, random));
  }
}
