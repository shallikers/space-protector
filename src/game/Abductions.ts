/**
 * Abduction and rescue: the rules that tie the landers, the men and the ship
 * together, with no drawing.
 *
 * - A lander that passes over a man on the ground starts an abduction, if the
 *   limit for the level allows and the rest since the last one is over. It moves slowly straight down to him, grabs
 *   him, and floats slowly straight up. At the top of the screen it eats him.
 * - Shoot it while it carries him and he falls. The ship catches a falling man
 *   by flying into him, and he hangs from its cable.
 * - When the ship flies down to the ground, the men let go one at a time,
 *   each a little way from any man already on the ground.
 *
 * The men's own moves, such as falling and walking, are in `Man`.
 */
import { Signal } from '../core/signal';
import { tuning } from '../tuning';
import type { Lander, Random } from './invaders';
import type { Man } from './men';
import { GROUND_Y, rel, VH, VW, wrapX } from './world';

/** What the rescue needs to know about the ship. */
export interface Carrier {
  x: number;
  y: number;
  alive: boolean;
  facing: 1 | -1;
  /** Its speed along the world, signed. */
  readonly vx: number;
}

export class Abductions {
  /** Emitted with the points for each catch and each man set down. */
  readonly points = new Signal<number>();
  /** Emitted with the lander when it escapes to the top with its man and eats him. */
  readonly escaped = new Signal<Lander>();
  /** How many men have been set down since the ship last came down to the ground. */
  #run = 0;
  /** Time until the next man may let go. */
  #letGoIn = 0;
  /** Time until the next abduction may start. */
  #restIn = 0;
  /** False only in unit tests, so they need not wait out the rests. */
  readonly #rests: boolean;
  readonly #random: Random;

  constructor(random: Random, options: { rests?: boolean } = {}) {
    this.#random = random;
    this.#rests = options.rests ?? true;
  }

  /** A fresh rest, between the shortest and the longest. */
  #rest(): number {
    const a = tuning.abduction;
    return this.#rests ? a.restMin + this.#random() * a.restExtra : 0;
  }

  /** Test mode only: lets the next abduction start straight away. */
  ready(): void {
    this.#restIn = 0;
  }

  /** How many men can be taken at once at a level: 2, then one more each biome, up to 4. */
  static limit(level: number): number {
    const a = tuning.abduction;
    return Math.min(a.maxLimit, a.startLimit + Math.floor((level - 1) / tuning.game.levelsPerTheme));
  }

  /** One step: abductions start, landers move down and up with their men, and the ship catches and sets down men. */
  update(dt: number, landers: readonly Lander[], men: readonly Man[], ship: Carrier | null, level: number): void {
    this.#hunt(dt, landers, men, level);
    if (ship?.alive) this.#rescue(dt, men, ship);
  }

  #hunt(dt: number, landers: readonly Lander[], men: readonly Man[], level: number): void {
    const a = tuning.abduction;
    this.#restIn = Math.max(0, this.#restIn - dt);
    let taking = 0;
    for (const l of landers) if (l.alive && l.mode !== 'flying') taking++;
    for (const l of landers) {
      if (!l.alive) continue;
      const man = l.prey;
      if (l.mode === 'flying') {
        // Mutants hunt the ship, not men.
        if (l.mutant || taking >= Abductions.limit(level) || this.#restIn > 0) continue;
        let found: Man | null = null;
        for (const m of men) if (m.state === 'walking' && Math.abs(rel(l.xd, m.x)) < a.startReach && l.y > m.y + a.grabHeight) found = m;
        if (!found) continue;
        l.mode = 'descending';
        l.prey = found;
        found.target(this.#random);
        taking++;
        this.#restIn = this.#rest();
        continue;
      }
      // An abducting lander moves in a straight line, away from the flock, but keeps spinning.
      l.t += dt;
      if (!man || !man.alive) {
        // Its man was shot: it gives up and flies on.
        l.resumeFlight();
      } else if (l.mode === 'descending') {
        // Slowly and predictably straight down until it is over him.
        const to = man.y + a.grabHeight;
        l.xd = wrapX(l.xd + Math.max(-a.descendSpeed * dt, Math.min(a.descendSpeed * dt, rel(man.x, l.xd))));
        l.x = l.xd;
        l.y = Math.max(to, l.y - a.descendSpeed * dt);
        if (man.state === 'targeted' && l.y - to < a.freezeGap) man.beam();
        if (l.y <= to && Math.abs(rel(man.x, l.xd)) < 0.5) {
          man.grab();
          l.mode = 'rising';
        }
      } else {
        // Up in a straight line, carrying him. At the top it eats him.
        l.y += a.riseSpeed * dt;
        man.x = l.xd;
        man.y = l.y - a.carryDrop;
        if (l.y >= VH / 2 - tuning.landers.topGap) {
          man.die();
          l.resumeFlight();
          this.escaped.emit(l);
        }
      }
    }
  }

  #rescue(dt: number, men: readonly Man[], ship: Carrier): void {
    const r = tuning.rescue, d = tuning.danger;
    let onCable = 0;
    for (const m of men) if (m.state === 'caught') onCable++;
    // Catching: the ship flies into a falling man.
    for (const m of men) {
      if (m.state !== 'falling') continue;
      const dx = rel(m.x, ship.x) / (d.shipHalfLength + r.reach), dy = (m.hitY - ship.y) / (d.shipHalfHeight + r.reach);
      if (dx * dx + dy * dy < 1) {
        m.catchOn(onCable++);
        this.points.emit(r.catchScore);
      }
    }
    // Hanging from the cable, each further forward, legs swinging with the ship.
    for (const m of men) {
      if (m.state !== 'caught') continue;
      // He slides to his place, so when the ship turns round the line swings across rather than jumping.
      const hold = wrapX(ship.x + ship.facing * (r.firstHold + m.slot * r.holdStep));
      m.x = wrapX(m.x + rel(hold, m.x) * Math.min(1, dt * r.holdFollow));
      // When the ship flies its lowest, their feet stop at the ground.
      m.y = Math.max(GROUND_Y, ship.y - r.hangDrop);
      const target = -ship.vx * r.swingPerSpeed;
      m.swingV = (m.swingV + (target - m.swing) * r.swingStiffness * dt) * Math.exp(-r.swingDamping * dt);
      m.swing += m.swingV * dt;
    }
    // Setting down: once the men's feet are near the ground they let go, one at a time.
    const low = ship.y - r.hangDrop - GROUND_Y < r.setDownHeight;
    if (!low) {
      this.#run = 0;
      this.#letGoIn = 0;
      return;
    }
    this.#letGoIn -= dt;
    if (this.#letGoIn > 0 || onCable === 0) return;
    // The first man on the cable with room below him lets go.
    let next: Man | null = null;
    for (const m of men) if (m.state === 'caught' && (!next || m.slot < next.slot) && this.#room(m, men)) next = m;
    if (!next) return;
    const slot = next.slot;
    next.release();
    next.celebrate = tuning.men.celebrateTime;
    for (const m of men) if (m.state === 'caught' && m.slot > slot) m.slot--;
    this.#run++;
    this.points.emit(r.setDownScore * this.#run);
    this.#letGoIn = r.letGoGap;
  }

  /** True if a man on the cable has room to land: far enough from every man on the ground. */
  #room(m: Man, men: readonly Man[]): boolean {
    const r = tuning.rescue, gap = VW * r.spacing;
    for (const o of men) {
      if (o === m) continue;
      // Standing, or with a lander coming for him, or still dropping the last few pixels: he is on the ground.
      const down = o.onGround || o.state === 'targeted' || o.state === 'beamed' || (o.state === 'falling' && o.y - GROUND_Y < r.setDownHeight);
      if (down && Math.abs(rel(m.x, o.x)) < gap) return false;
    }
    return true;
  }

  /** A lander was destroyed: the man it was carrying falls, and one it was coming for carries on. */
  release(lander: Lander): void {
    const man = lander.prey;
    if (man?.alive) {
      if (man.state === 'carried') man.release();
      else man.free();
    }
    lander.resumeFlight();
  }

  /** The ship was lost: every man on its cable falls. */
  shipLost(men: readonly Man[]): void {
    for (const m of men) if (m.state === 'caught') m.release();
    this.#run = 0;
  }

  reset(): void {
    this.#run = 0;
    this.#letGoIn = 0;
    this.#restIn = this.#rest();
  }
}
