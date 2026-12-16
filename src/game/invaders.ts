/**
 * The invaders, the eggs and the swarm: their rules, with no drawing.
 *
 * Each kind lives in a fixed pool, made once. Killing one only marks it as not
 * alive, and spawning reuses a free one, so nothing is created during play.
 */
import { tuning } from '../tuning';
import type { Man } from './men';
import { GROUND_Y, rel, VH, WORLD, wrapX } from './world';

export type Random = () => number;

/** Something that can be shot: it has a place in the world and is alive or not. */
export interface Target {
  alive: boolean;
  /** Where it is drawn and hit, along the world. */
  readonly hitX: number;
  y: number;
  /** The height it is hit at, if not `y`. */
  readonly hitY?: number;
}

/** A Catmull-Rom spline: a smooth curve through p1 and p2, shaped by p0 before and p3 after, for u from 0 to 1. */
export function catmullRom(p0: number, p1: number, p2: number, p3: number, u: number): number {
  const u2 = u * u, u3 = u2 * u;
  return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (3 * p1 - p0 - 3 * p2 + p3) * u3);
}

/**
 * A lander. It drifts along the world in big, smooth curves: it picks random
 * heights along its path and flies a spline through them, so its next move is
 * hard to guess. A steering push from the flock keeps it clear of its neighbours.
 */
export class Lander implements Target {
  alive = false;
  x = 0;
  y = 0;
  /** Where it is drawn and hit: its path plus the steering push. */
  xd = 0;
  t = 0;
  vx = 0;
  /** The heights the path passes through: the one before, the one just left, the one ahead and the one after. */
  readonly knots: [number, number, number, number] = [0, 0, 0, 0];
  /** The length along the world from one height to the next, and how far along it the lander is. */
  leg = 1;
  along = 0;
  /** The steering push away from neighbours, and how fast it is changing. */
  ox = 0;
  oy = 0;
  pvx = 0;
  pvy = 0;
  /** Time until its next volley of missiles, and whether that volley is the cross rather than the plus. */
  fireIn = 0;
  diagonal = false;
  /** Flying its path, going down for a man, or rising with him. */
  mode: 'flying' | 'descending' | 'rising' = 'flying';
  /** The man it is abducting. */
  prey: Man | null = null;
  /** True once it has escaped with a man and eaten him. A mutant hunts the ship instead. */
  mutant = false;

  get hitX(): number {
    return this.xd;
  }

  spawn(random: Random): void {
    const l = tuning.landers;
    this.alive = true;
    this.x = random() * WORLD;
    this.t = random() * 10;
    this.vx = (random() < 0.5 ? -1 : 1) * l.drift * (0.6 + random() * 0.8);
    for (let i = 0; i < 4; i++) this.knots[i] = Lander.height(random);
    this.leg = Lander.legLength(random);
    this.along = random() * this.leg;
    Object.assign(this, { ox: 0, oy: 0, pvx: 0, pvy: 0, mode: 'flying', prey: null, mutant: false });
    this.#place();
  }

  /** Turns it into a mutant, hunting from where it is. */
  mutate(): void {
    this.mutant = true;
    this.jinkIn = 0;
    this.mode = 'flying';
    this.prey = null;
    this.x = this.xd;
  }

  /** A mutant's current jink: its height above or below the ship, its speed, and the time to the next one. */
  jinkY = 0;
  jinkSpeed = 0;
  jinkIn = 0;

  /**
   * A mutant's move: fast and erratic, always heading for the ship to ram it.
   * Every so often it jinks to a new height around the ship's and its speed
   * jumps. Close to the ship it lunges at it, level. With no ship to chase,
   * it carries on the way it was going.
   */
  hunt(dt: number, ship: { x: number; y: number; alive: boolean } | null, random: Random): void {
    const m = tuning.mutants, l = tuning.landers;
    this.t += dt;
    this.jinkIn -= dt;
    if (this.jinkIn <= 0) {
      this.jinkIn = m.jinkMin + random() * m.jinkExtra;
      this.jinkY = (random() * 2 - 1) * m.jinkHeight;
      this.jinkSpeed = m.speed * (1 + (random() * 2 - 1) * m.surge);
    }
    const dir = this.vx < 0 ? -1 : 1;
    if (ship?.alive) {
      const dx = rel(ship.x, this.xd);
      const heading = Math.abs(dx) > m.turnGap ? Math.sign(dx) : dir;
      this.vx = heading * this.jinkSpeed;
      const aim = ship.y + (Math.abs(dx) < m.lungeRange ? 0 : this.jinkY);
      this.y += Math.max(-m.climb * dt, Math.min(m.climb * dt, aim - this.y));
    } else {
      this.vx = dir * this.jinkSpeed;
    }
    this.x = wrapX(this.x + this.vx * dt);
    this.xd = this.x;
    this.y = Math.max(GROUND_Y + l.minHeight, Math.min(VH / 2 - l.topGap, this.y));
  }

  /** Back to flying its path from where it is now, after an abduction. */
  resumeFlight(): void {
    this.mode = 'flying';
    this.prey = null;
    this.x = this.xd;
    const knot = Math.max(tuning.landers.flightLow, Math.min(tuning.landers.flightHigh, this.y));
    this.knots.fill(knot);
    this.along = 0;
    // Any gap from its path goes into the steering push, so the spring eases it back rather than it jumping.
    Object.assign(this, { ox: 0, oy: this.y - knot, pvx: 0, pvy: 0 });
  }

  /** A random height for the path. */
  static height(random: Random): number {
    const l = tuning.landers;
    return l.flightLow + random() * (l.flightHigh - l.flightLow);
  }

  /** A random length for one leg of the path. */
  static legLength(random: Random): number {
    return tuning.landers.legMin + random() * tuning.landers.legExtra;
  }

  /** Moves on along the path. `pushX` and `pushY` are the flock's steering push this step. */
  update(dt: number, random: Random, pushX = 0, pushY = 0): void {
    const l = tuning.landers;
    this.t += dt;
    this.x = wrapX(this.x + this.vx * dt);
    this.along += Math.abs(this.vx) * dt;
    while (this.along >= this.leg) {
      // Past the height ahead: shift along and pick a new one at the end.
      this.along -= this.leg;
      this.knots.shift();
      this.knots.push(Lander.height(random));
      this.leg = Lander.legLength(random);
    }
    // The push is a spring: steering moves the lander off its path, and the spring brings it back.
    const damp = Math.exp(-l.steerDamping * dt);
    this.pvx = (this.pvx + (pushX - this.ox * l.steerSpring) * dt) * damp;
    this.pvy = (this.pvy + (pushY - this.oy * l.steerSpring) * dt) * damp;
    // The push never takes it further than steerReach from its path.
    const r = l.steerReach;
    this.ox = Math.max(-r, Math.min(r, this.ox + this.pvx * dt));
    this.oy = Math.max(-r, Math.min(r, this.oy + this.pvy * dt));
    this.#place();
  }

  /** How far open the claws are, from 0 to 1. */
  get clawOpen(): number {
    return (Math.sin(this.t * 1.4) + 1) / 2;
  }

  /** The height of the path at this point, before any push. */
  get pathY(): number {
    const [p0, p1, p2, p3] = this.knots;
    return catmullRom(p0, p1, p2, p3, this.along / this.leg);
  }

  #place(): void {
    const l = tuning.landers;
    this.y = Math.max(GROUND_Y + l.minHeight, Math.min(VH / 2 - l.topGap, this.pathY + this.oy));
    this.xd = wrapX(this.x + this.ox);
  }
}

/** Something the landers steer round. */
interface Obstacle {
  alive: boolean;
  readonly hitX: number;
  y: number;
}

/**
 * The flock's steering: each lander is pushed away from any other lander,
 * egg or dart that comes within sight, harder the closer it is.
 */
export function steerLanders(landers: readonly Lander[], others: ReadonlyArray<readonly Obstacle[]>, dt: number, random: Random): void {
  for (const a of landers) {
    // An abducting lander moves in a straight line, and a mutant hunts the ship, so the flock steers neither.
    if (!a.alive || a.mode !== 'flying' || a.mutant) continue;
    push.x = 0;
    push.y = 0;
    for (const o of landers) pushAway(a, o);
    for (const group of others) for (const o of group) pushAway(a, o);
    a.update(dt, random, push.x, push.y);
  }
}

/** This step's push, reused so the loop creates nothing. */
const push = { x: 0, y: 0 };

/** Adds the push on lander `a` away from `o`, if `o` is within sight. */
function pushAway(a: Lander, o: Obstacle): void {
  const l = tuning.landers;
  if (o === a || !o.alive) return;
  const dx = rel(a.xd, o.hitX), dy = a.y - o.y, d = Math.hypot(dx, dy);
  if (d >= l.sight) return;
  // Two exactly on top of each other: push one up.
  if (d < 1) {
    push.y += l.steer;
    return;
  }
  const k = (l.steer * (l.sight - d)) / l.sight / d;
  push.x += dx * k;
  push.y += dy * k;
}

/** The Morse code for the letters the egg lights spell. */
const MORSE: Readonly<Record<string, string>> = { P: '.--.', R: '.-.', O: '---', T: '-', E: '.', C: '-.-.' };

/** The egg light's pattern: a list of [on, length in dots], with the usual Morse gaps. */
export function morseSequence(word: string): Array<[0 | 1, number]> {
  const sequence: Array<[0 | 1, number]> = [];
  for (const ch of word) {
    const code = MORSE[ch] ?? '';
    [...code].forEach((symbol, i) => {
      sequence.push([1, symbol === '.' ? 1 : 3]);
      if (i < code.length - 1) sequence.push([0, 1]);
    });
    sequence.push([0, 3]);
  }
  // A longer gap before the word repeats.
  const last = sequence[sequence.length - 1];
  if (last) last[1] = 7;
  return sequence;
}

const EGG_MORSE = morseSequence(tuning.eggs.morseWord);
const EGG_MORSE_TOTAL = EGG_MORSE.reduce((sum, [, n]) => sum + n, 0);

/** True if the egg light is on at a given time. */
export function morseOn(t: number): boolean {
  let u = (t / tuning.eggs.morseDot) % EGG_MORSE_TOTAL;
  for (const [on, n] of EGG_MORSE) {
    if (u < n) return on === 1;
    u -= n;
  }
  return false;
}

export class Egg implements Target {
  alive = false;
  x = 0;
  y = 0;
  baseY = 0;
  t = 0;

  get hitX(): number {
    return this.x;
  }

  spawn(random: Random): void {
    const e = tuning.eggs;
    this.alive = true;
    this.x = random() * WORLD;
    this.baseY = e.minY + random() * e.rangeY;
    this.t = random() * 10;
    this.y = this.baseY;
  }

  update(dt: number): void {
    const e = tuning.eggs;
    this.t += dt;
    this.x = wrapX(this.x + e.drift * dt);
    this.y = this.baseY + Math.sin(this.t * 0.8) * e.bob;
  }

  get lightOn(): boolean {
    return morseOn(this.t);
  }
}

export class Dart implements Target {
  alive = false;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  /** How hard it is accelerating forwards, from 0, for its jet. */
  push = 0;

  get hitX(): number {
    return this.x;
  }
}

/**
 * The swarm: darts that hatch from a shot egg and fly as a boids flock.
 * Each dart keeps its distance from close neighbours, steers towards the
 * flock's middle and matches its speed, and is pulled towards the ship.
 */
export class Swarm {
  readonly darts: Dart[] = Array.from({ length: tuning.darts.max }, () => new Dart());

  /** Hatches darts in a ring round a point, from the free ones in the pool. */
  hatch(x: number, y: number, random: Random): void {
    const d = tuning.darts;
    let n = tuning.eggs.hatch;
    for (const dart of this.darts) {
      if (n <= 0) break;
      if (dart.alive) continue;
      const a = random() * Math.PI * 2;
      Object.assign(dart, { alive: true, x: wrapX(x + Math.cos(a) * 20), y: y + Math.sin(a) * 20, vx: Math.cos(a) * d.hatchSpeed, vy: Math.sin(a) * d.hatchSpeed });
      n--;
    }
  }

  /** Moves the flock on. With no ship to chase, it pulls towards its own middle only. */
  update(dt: number, chase: { x: number; y: number } | null): void {
    const t = tuning.darts;
    const alive = this.darts.filter((d) => d.alive);
    for (const d of alive) {
      let ax = 0;
      let ay = 0;
      let cx = 0;
      let cy = 0;
      let vx = 0;
      let vy = 0;
      let n = 0;
      for (const o of alive) {
        if (o === d) continue;
        const dx = rel(o.x, d.x);
        const dy = o.y - d.y;
        const dist = Math.hypot(dx, dy);
        if (dist < t.sight) {
          n++;
          cx += dx;
          cy += dy;
          vx += o.vx;
          vy += o.vy;
          if (dist < t.personalSpace) {
            ax -= (dx / (dist * dist + 1)) * t.separation;
            ay -= (dy / (dist * dist + 1)) * t.separation;
          }
        }
      }
      if (n) {
        ax += (cx / n) * t.cohesion + (vx / n - d.vx) * t.alignment;
        ay += (cy / n) * t.cohesion + (vy / n - d.vy) * t.alignment;
      }
      if (chase) {
        ax += rel(chase.x, d.x) * t.chase;
        ay += (chase.y - d.y) * t.chase;
      }
      const am = Math.hypot(ax, ay);
      if (am > t.turn) {
        ax *= t.turn / am;
        ay *= t.turn / am;
      }
      d.vx += ax * dt;
      d.vy += ay * dt;
      const speed = Math.hypot(d.vx, d.vy);
      if (speed > t.speed) {
        d.vx *= t.speed / speed;
        d.vy *= t.speed / speed;
      }
      d.x = wrapX(d.x + d.vx * dt);
      d.y = Math.max(GROUND_Y + t.minHeight, Math.min(VH / 2 - t.topGap, d.y + d.vy * dt));
      d.push = Math.max(0, (ax * d.vx + ay * d.vy) / (speed || 1)) / t.turn;
    }
  }

  clear(): void {
    for (const d of this.darts) d.alive = false;
  }
}
