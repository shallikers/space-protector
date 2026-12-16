/**
 * The men: their rules, with no drawing.
 *
 * At the start of every level the men parachute in. Each falls fast at first,
 * then his parachute opens and he floats down the last part. On landing his
 * knees bend and the parachute crumples. On the ground he walks slowly, turns
 * round now and then, and waves when the ship flies past.
 *
 * When a lander comes for him he never runs. He points at it, fires a little
 * gun that does no harm, then cowers, each in one of several versions picked
 * at random. In the beam he freezes. Carried, he kicks. Dropped, he falls with
 * no parachute and dies if he falls too far. Caught by the ship, he hangs from
 * its cable until it sets him down, and he celebrates.
 */
import { tuning } from '../tuning';
import type { Random } from './invaders';
import { GROUND_Y, rel, VH, WORLD, wrapX } from './world';

export type ManState = 'dropping' | 'landing' | 'walking' | 'targeted' | 'beamed' | 'carried' | 'falling' | 'caught' | 'dead';

/** How many versions each reaction has: pointing, the little gun and cowering. */
export const REACTION_VERSIONS = 3;

export class Man {
  /** False once he is dead. The laser can hit him while he is alive. */
  alive = true;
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
  /** The versions of his reactions to a lander, picked when one comes for him: point, gun, cower. */
  readonly reactions: [number, number, number] = [0, 0, 0];
  /** Falling: his speed down, and the height he fell from. */
  vy = 0;
  fallFrom = 0;
  /** On the ship's cable: his place in the line, and how far his legs swing, with its speed. */
  slot = 0;
  swing = 0;
  swingV = 0;
  /** Time left of his celebration after being set down. */
  celebrate = 0;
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
    this.alive = true;
    this.celebrate = 0;
    this.#turnIn = this.#nextTurn(random);
  }

  /** Where the laser hits him: his middle. */
  get hitX(): number {
    return this.x;
  }
  get hitY(): number {
    return this.y + tuning.men.middle;
  }

  /** True while he stands on the ground, free to be taken. */
  get onGround(): boolean {
    return this.state === 'walking' || this.state === 'landing';
  }

  /** A lander is coming for him: he stops, and picks how he will react. */
  target(random: Random): void {
    this.#enter('targeted');
    this.wave = 0;
    this.celebrate = 0;
    for (let i = 0; i < 3; i++) this.reactions[i] = Math.floor(random() * REACTION_VERSIONS);
  }

  /** The beam has him: he freezes. */
  beam(): void {
    this.#enter('beamed');
  }

  /** The lander's legs have him. */
  grab(): void {
    this.#enter('carried');
  }

  /** The lander coming for him was shot before it grabbed him: he carries on. */
  free(): void {
    this.#enter('walking');
  }

  /** Let go from a height: he falls with no parachute. */
  release(): void {
    this.#enter('falling');
    this.vy = 0;
    this.fallFrom = this.y;
  }

  /** Caught by the ship, taking a place on its cable. */
  catchOn(slot: number): void {
    this.#enter('caught');
    this.slot = slot;
    this.swing = 0;
    this.swingV = 0;
  }

  die(): void {
    this.#enter('dead');
    this.alive = false;
  }

  #enter(state: ManState): void {
    this.state = state;
    this.t = 0;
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
  update(dt: number, ship: { x: number; alive: boolean } | null, random: Random, realDt = dt): 'died' | null {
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
      return null;
    }
    if (this.state === 'falling') {
      // Gentle gravity, so the player has time to catch him. Too far a fall kills him.
      this.vy = Math.max(-m.fallMax, this.vy - m.gravity * dt);
      this.y += this.vy * dt;
      if (this.y > GROUND_Y) return null;
      this.y = GROUND_Y;
      if (this.fallFrom - GROUND_Y > m.deadlyFall) {
        this.die();
        return 'died';
      }
      this.#enter('landing');
      return null;
    }
    if (this.state === 'landing') {
      if (this.t >= m.landTime) this.#enter('walking');
      return null;
    }
    if (this.state !== 'walking') return null;
    // Walking, but he stops to wave or to celebrate.
    this.celebrate = Math.max(0, this.celebrate - dt);
    if (this.wave <= 0 && this.celebrate <= 0) this.x = wrapX(this.x + this.facing * m.walkSpeed * dt);
    this.#turnIn -= dt;
    if (this.#turnIn <= 0) {
      this.facing = this.facing === 1 ? -1 : 1;
      this.#turnIn = this.#nextTurn(random);
    }
    const near = ship !== null && ship.alive && Math.abs(rel(ship.x, this.x)) < m.waveReach;
    if (near && !this.#sawShip) this.wave = m.waveTime;
    this.#sawShip = near;
    return null;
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

  /**
   * Drops the men on the ground in again from above the view, at new places
   * round the world, a little apart in height. The dead stay dead, and a man
   * on the ship's cable or falling stays where he is.
   */
  static dropAll(men: readonly Man[], random: Random): void {
    const m = tuning.men;
    const places = Man.places(men.length, random);
    men.forEach((man, i) => {
      if (man.onGround) man.drop(places[i] ?? 0, VH / 2 + m.dropFrom + random() * m.dropSpread, random);
    });
  }
}
