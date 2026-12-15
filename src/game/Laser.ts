/**
 * The laser: its rules, with no drawing.
 *
 * A beam is lethal only as it fires: everything on its line is hit at once.
 * The beam then glows and clears from the nose forwards. It stays fixed to the
 * ship's nose until the ship turns round.
 */
import { tuning } from '../tuning';
import type { Target } from './invaders';
import type { Ship } from './Ship';
import { rel, VW, wrapX } from './world';

export class Beam {
  /** Time left, from the laser's life down to 0. */
  life = 0;
  x = 0;
  y = 0;
  dir: 1 | -1 = 1;
  len = 0;
  /** True while the beam follows the ship's nose. */
  attached = false;
}

export class Laser {
  readonly beams: Beam[] = Array.from({ length: tuning.laser.maxBeams }, () => new Beam());
  #next = 0;
  readonly #ship: Ship;

  constructor(ship: Ship) {
    this.#ship = ship;
    ship.reversed.connect(() => {
      for (const b of this.beams) b.attached = false;
    });
  }

  /** Fires a beam from the ship's nose. Returns the targets it hits, each with its kind. */
  fire<K extends string>(targets: ReadonlyArray<{ target: Target; kind: K; reach: number }>): Array<{ target: Target; kind: K }> {
    const l = tuning.laser;
    const ship = this.#ship;
    const beam = this.beams[this.#next++ % this.beams.length];
    if (!beam) return [];
    Object.assign(beam, { life: l.life, attached: true, dir: ship.facing, y: ship.y + l.heightOffset, x: wrapX(ship.x + ship.facing * l.noseOffset), len: VW * l.range });
    const hits: Array<{ target: Target; kind: K }> = [];
    for (const t of targets) {
      if (!t.target.alive) continue;
      const along = rel(t.target.hitX, beam.x) * beam.dir;
      if (along > -l.hitBehind && along < beam.len && Math.abs((t.target.hitY ?? t.target.y) - beam.y) < t.reach) hits.push(t);
    }
    return hits;
  }

  update(dt: number): void {
    const ship = this.#ship;
    for (const b of this.beams) {
      if (b.life <= 0) continue;
      b.life -= dt;
      if (b.attached) b.x = wrapX(ship.x + ship.facing * tuning.laser.noseOffset);
    }
  }

  clear(): void {
    for (const b of this.beams) b.life = 0;
  }
}
