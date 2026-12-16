/**
 * The landers' missiles: their rules, with no drawing.
 *
 * - Each lander fires four at once: a plus (up, down, left, right), then a
 *   cross turned 45 degrees, then a plus again, and so on.
 * - A missile flies a fixed distance in a fixed time, then disappears.
 * - Between volleys a lander waits a random gap. But if the ship lines up
 *   with one of its eight directions and none of its missiles is in flight,
 *   it fires at once, on the shape that holds the ship's direction.
 * - Close to the ship, while the ship is still ahead of it, a missile fires
 *   its rocket harder and curves in a little. The turn is small and late,
 *   mainly for show. A test checks it adds little danger.
 *
 * Missiles live in a fixed pool, so none are created during play.
 */
import { tuning } from '../tuning';
import type { Lander, Random } from './invaders';
import { rel, VH, type World, wrapX } from './world';

export class Missile {
  alive = false;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  /** Time left before it disappears. */
  life = 0;
  /** How hard its rocket is firing for the late burst, from 0 to 1. */
  burst = 0;
  /** The lander that fired it. */
  owner: Lander | null = null;
}

/** The eight directions, as angles: the plus is the even ones, the cross the odd. */
const DIRECTIONS = Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4);

/** How far a missile flies, and its speed. */
export const missileRange = (): number => VH * tuning.missiles.rangeShare;
export const missileSpeed = (): number => missileRange() / tuning.missiles.life;

/**
 * Which of the lander's eight directions the ship sits on, or -1 if none.
 * Lined up means close enough to the line that a missile flying along it would
 * touch the ship, and within the missiles' range.
 */
export function lineUp(fromX: number, fromY: number, ship: { x: number; y: number }): number {
  const dx = rel(ship.x, fromX), dy = ship.y - fromY;
  const reach = missileRange();
  if (Math.hypot(dx, dy) > reach) return -1;
  const hitX = tuning.danger.shipHalfLength + tuning.missiles.reach, hitY = tuning.danger.shipHalfHeight + tuning.missiles.reach;
  for (let k = 0; k < 8; k++) {
    const a = DIRECTIONS[k] ?? 0, cx = Math.cos(a), cy = Math.sin(a);
    const along = dx * cx + dy * cy;
    if (along <= 0) continue;
    // How far the ship sits off the line, measured against its touching oval, as in `touching`.
    const ox = (dx - along * cx) / hitX, oy = (dy - along * cy) / hitY;
    if (ox * ox + oy * oy < 1) return k;
  }
  return -1;
}

export class Missiles {
  readonly missiles: Missile[] = Array.from({ length: tuning.missiles.pool }, () => new Missile());

  /** Gives a lander a fresh wait before its first volley, starting with a plus. */
  arm(lander: Lander, random: Random): void {
    lander.fireIn = Missiles.gap(random);
    lander.diagonal = false;
  }

  static gap(random: Random): number {
    return tuning.missiles.gapMin + random() * tuning.missiles.gapExtra;
  }

  /** True if any missile this lander fired is still flying. */
  inFlight(lander: Lander): boolean {
    return this.missiles.some((m) => m.alive && m.owner === lander);
  }

  /** Fires a volley of four from a lander: the plus, or the cross if `diagonal`. */
  fire(lander: Lander, diagonal: boolean): void {
    const speed = missileSpeed();
    let n = 4;
    for (const m of this.missiles) {
      if (n <= 0) break;
      if (m.alive) continue;
      const a = DIRECTIONS[(4 - n) * 2 + (diagonal ? 1 : 0)] ?? 0;
      Object.assign(m, { alive: true, x: lander.xd, y: lander.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: tuning.missiles.life, burst: 0, owner: lander });
      n--;
    }
    lander.diagonal = !diagonal;
  }

  /**
   * One step: the missiles fly, and each lander on screen fires when its gap is up,
   * or at once when the ship lines up with it. With no ship to aim at, nobody fires.
   */
  update(dt: number, landers: readonly Lander[], ship: { x: number; y: number; alive: boolean } | null, world: World, random: Random): void {
    const t = tuning.missiles;
    for (const m of this.missiles) {
      if (!m.alive) continue;
      m.life -= dt;
      if (m.life <= 0) {
        m.alive = false;
        continue;
      }
      if (ship?.alive) {
        const dx = rel(ship.x, m.x), dy = ship.y - m.y, d = Math.hypot(dx, dy);
        // Only while the ship is still ahead: a missile that has passed it does not turn back.
        const ahead = dx * m.vx + dy * m.vy > 0;
        if (d < t.burstRange && ahead) m.burst = Math.min(1, m.burst + dt / t.burstRise);
        else m.burst = Math.max(0, m.burst - dt / t.burstRise);
        if (m.burst > 0) {
          // A small, late turn towards the ship, and more speed.
          const speed = Math.hypot(m.vx, m.vy), heading = Math.atan2(m.vy, m.vx);
          let turn = Math.atan2(dy, dx) - heading;
          turn = Math.atan2(Math.sin(turn), Math.cos(turn));
          const step = Math.max(-t.burstTurn * dt, Math.min(t.burstTurn * dt, turn)) * m.burst;
          const target = missileSpeed() * (1 + (t.burstBoost - 1) * m.burst);
          const v = speed + (target - speed) * Math.min(1, dt * 6);
          m.vx = Math.cos(heading + step) * v;
          m.vy = Math.sin(heading + step) * v;
        }
      }
      m.x = wrapX(m.x + m.vx * dt);
      m.y += m.vy * dt;
    }
    if (!ship?.alive) return;
    for (const l of landers) {
      // Only a lander flying its path fires. While abducting, it holds its fire.
      // Mutants never fire.
      if (!l.alive || l.mode !== 'flying' || l.mutant || !world.onScreen(l.xd)) continue;
      l.fireIn -= dt;
      const lined = lineUp(l.xd, l.y, ship);
      if (lined >= 0 && !this.inFlight(l)) {
        // Fire the shape that holds the ship's direction. The plus and cross carry on alternating from there.
        this.fire(l, lined % 2 === 1);
        l.fireIn = Missiles.gap(random);
      } else if (l.fireIn <= 0) {
        this.fire(l, l.diagonal);
        l.fireIn = Missiles.gap(random);
      }
    }
  }

  /** The missile touching the ship, if any. */
  touching(ship: { x: number; y: number }): Missile | null {
    const d = tuning.danger, r = tuning.missiles.reach;
    for (const m of this.missiles) {
      if (!m.alive) continue;
      const dx = rel(m.x, ship.x) / (d.shipHalfLength + r), dy = (m.y - ship.y) / (d.shipHalfHeight + r);
      if (dx * dx + dy * dy < 1) return m;
    }
    return null;
  }

  clear(): void {
    for (const m of this.missiles) m.alive = false;
  }
}
