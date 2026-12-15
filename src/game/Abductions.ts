/**
 * Abduction and rescue: the rules that tie the landers, the men and the ship
 * together, with no drawing.
 *
 * - A lander that passes over a man on the ground starts an abduction, if the
 *   limit for the level allows. It moves slowly straight down to him, grabs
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
  readonly #random: Random;

  constructor(random: Random) {
    this.#random = random;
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
    let taking = landers.filter((l) => l.alive && l.mode !== 'flying').length;
    for (const l of landers) {
      if (!l.alive) continue;
      const man = l.prey;
      if (l.mode === 'flying') {
        if (taking >= Abductions.limit(level)) continue;
        const found = men.find((m) => m.state === 'walking' && Math.abs(rel(l.xd, m.x)) < a.startReach && l.y > m.y + a.grabHeight);
        if (!found) continue;
        l.mode = 'descending';
        l.prey = found;
        found.target(this.#random);
        taking++;
      } else if (!man || !man.alive) {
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
    // Catching: the ship flies into a falling man.
    for (const m of men) {
      if (m.state !== 'falling') continue;
      const dx = rel(m.x, ship.x) / (d.shipHalfLength + r.reach), dy = (m.hitY - ship.y) / (d.shipHalfHeight + r.reach);
      if (dx * dx + dy * dy < 1) {
        m.catchOn(this.#caught(men).length);
        this.points.emit(r.catchScore);
      }
    }
    const caught = this.#caught(men);
    // Hanging from the cable, each further forward, legs swinging with the ship.
    for (const m of caught) {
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
    if (this.#letGoIn > 0) return;
    const gap = VW * r.spacing;
    // A man still dropping the last few pixels counts as on the ground.
    const down = (o: Man): boolean => o.onGround || (o.state === 'falling' && o.y - GROUND_Y < r.setDownHeight);
    const next = caught.find((m) => men.every((o) => o === m || !down(o) || Math.abs(rel(m.x, o.x)) >= gap));
    if (!next) return;
    next.release();
    next.celebrate = tuning.men.celebrateTime;
    for (const m of caught) if (m.slot > next.slot) m.slot--;
    this.#run++;
    this.points.emit(r.setDownScore * this.#run);
    this.#letGoIn = r.letGoGap;
  }

  /** The men on the ship's cable, in the order they were caught. */
  #caught(men: readonly Man[]): Man[] {
    return men.filter((m) => m.state === 'caught').sort((p, q) => p.slot - q.slot);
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
  }
}
