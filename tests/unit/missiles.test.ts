import { describe, expect, it } from 'vitest';
import { Blasts } from '../../src/game/Blasts';
import { Lander } from '../../src/game/invaders';
import { lineUp, Missiles, missileRange } from '../../src/game/Missiles';
import { Play } from '../../src/game/Play';
import { VH, World } from '../../src/game/world';
import { tuning } from '../../src/tuning';
import { seeded } from './helpers';

let random = seeded(12);

/** A world with the camera on x 1000, and a still lander there at height 0. */
function setUp(): { world: World; missiles: Missiles; lander: Lander } {
  random = seeded(12);
  const world = new World();
  world.camX = 1000;
  const lander = new Lander();
  lander.spawn(random);
  Object.assign(lander, { x: 1000, xd: 1000, y: 0, vx: 0 });
  const missiles = new Missiles();
  missiles.arm(lander, random);
  return { world, missiles, lander };
}

const angles = (missiles: Missiles): number[] =>
  missiles.missiles.filter((m) => m.alive).map((m) => Math.round((Math.atan2(m.vy, m.vx) * 180) / Math.PI + 360) % 360).sort((a, b) => a - b);

describe('missiles', () => {
  it('fire four at once in a plus, then a cross, then a plus again', () => {
    const { missiles, lander } = setUp();
    missiles.fire(lander, lander.diagonal);
    expect(angles(missiles)).toEqual([0, 90, 180, 270]);
    missiles.clear();
    missiles.fire(lander, lander.diagonal);
    expect(angles(missiles)).toEqual([45, 135, 225, 315]);
    missiles.clear();
    missiles.fire(lander, lander.diagonal);
    expect(angles(missiles)).toEqual([0, 90, 180, 270]);
  });

  it('fly 30% of the play height in three quarters of a second, then disappear', () => {
    const { world, missiles, lander } = setUp();
    missiles.fire(lander, false);
    const up = missiles.missiles.find((m) => m.alive && m.vy > 0);
    if (!up) throw new Error('no missile going up');
    for (let i = 0; i < Math.round(tuning.missiles.life * 60) - 1; i++) missiles.update(1 / 60, [], null, world, random);
    expect(up.y).toBeCloseTo(VH * tuning.missiles.rangeShare, -1);
    missiles.update(2 / 60, [], null, world, random);
    expect(up.alive).toBe(false);
  });

  it('wait a random 0.5 to 2 seconds between volleys', () => {
    random = seeded(12);
    for (let i = 0; i < 50; i++) {
      const gap = Missiles.gap(random);
      expect(gap).toBeGreaterThanOrEqual(tuning.missiles.gapMin);
      expect(gap).toBeLessThanOrEqual(tuning.missiles.gapMin + tuning.missiles.gapExtra);
    }
    const { world, missiles, lander } = setUp();
    const ship = { x: 1000 + 400, y: 200, alive: true };
    lander.fireIn = 0.5;
    missiles.update(0.4, [lander], ship, world, random);
    expect(missiles.inFlight(lander)).toBe(false);
    missiles.update(0.2, [lander], ship, world, random);
    expect(missiles.inFlight(lander)).toBe(true);
  });

  it('always fire when the ship lines up and none is in flight, on the shape that holds the ship', () => {
    const { world, missiles, lander } = setUp();
    lander.fireIn = 99;
    // The ship up and to the right, on the 45 degree line, within range.
    const ship = { x: 1000 + 60, y: 60, alive: true };
    expect(lineUp(lander.xd, lander.y, ship)).toBe(1);
    missiles.update(1 / 60, [lander], ship, world, random);
    expect(angles(missiles)).toEqual([45, 135, 225, 315]);
    // With its missiles still flying, it does not fire again.
    const count = missiles.missiles.filter((m) => m.alive).length;
    missiles.update(1 / 60, [lander], ship, world, random);
    expect(missiles.missiles.filter((m) => m.alive).length).toBe(count);
  });

  it('do not count the ship as lined up when it is off the lines or out of range', () => {
    expect(lineUp(0, 0, { x: 60, y: 30 })).toBe(-1);
    expect(lineUp(0, 0, { x: missileRange() + 20, y: 0 })).toBe(-1);
    expect(lineUp(0, 0, { x: 0, y: -100 })).toBe(6);
    // 20 pixels beside the line going up: the next missile up would touch the ship, so it counts.
    expect(lineUp(0, 0, { x: 20, y: 100 })).toBe(2);
  });

  it('fire their rocket harder near the ship, and curve in a little', () => {
    const { world, missiles, lander } = setUp();
    missiles.fire(lander, false);
    const right = missiles.missiles.find((m) => m.alive && m.vx > 0);
    if (!right) throw new Error('no missile going right');
    const speed = Math.hypot(right.vx, right.vy);
    const ship = { x: 1000 + 40, y: 8, alive: true };
    for (let i = 0; i < 7; i++) missiles.update(1 / 60, [], ship, world, random);
    expect(right.burst).toBeGreaterThan(0.5);
    expect(Math.hypot(right.vx, right.vy)).toBeGreaterThan(speed * 1.03);
    expect(right.vy).toBeGreaterThan(0);
  });

  it('do not turn back once they have passed the ship', () => {
    const { world, missiles, lander } = setUp();
    missiles.fire(lander, false);
    const right = missiles.missiles.find((m) => m.alive && m.vx > 0);
    if (!right) throw new Error('no missile going right');
    right.x = 1000 + 30;
    const ship = { x: 1000 + 10, y: 20, alive: true };
    for (let i = 0; i < 15; i++) missiles.update(1 / 60, [], ship, world, random);
    expect(right.burst).toBe(0);
    expect(right.vy).toBe(0);
  });

  it('add only a little danger with the late burst', () => {
    // A still ship at every point near a lander. Count how often a plus or a cross hits it, with the burst and without.
    const hits = (burst: boolean): number => {
      const saved = tuning.missiles.burstRange;
      // The tuning is read-only to the game; the test switches the burst off for the comparison.
      const knobs = tuning.missiles as { burstRange: number };
      if (!burst) knobs.burstRange = 0;
      let n = 0;
      for (let sx = -200; sx <= 200; sx += 8) {
        for (let sy = -200; sy <= 200; sy += 8) {
          for (const diagonal of [false, true]) {
            const { world, missiles, lander } = setUp();
            missiles.fire(lander, diagonal);
            const ship = { x: 1000 + sx, y: sy, alive: true };
            let hit = false;
            for (let i = 0; i < 50 && !hit; i++) {
              missiles.update(1 / 60, [], ship, world, random);
              hit = missiles.touching(ship) !== null;
            }
            if (hit) n++;
          }
        }
      }
      knobs.burstRange = saved;
      return n;
    };
    const without = hits(false), withBurst = hits(true);
    expect(without).toBeGreaterThan(0);
    expect(withBurst).toBeLessThanOrEqual(without * 1.1);
  });

  it('never fire from off screen, or with no ship', () => {
    const { world, missiles, lander } = setUp();
    lander.fireIn = 0;
    missiles.update(1 / 60, [lander], null, world, random);
    expect(missiles.inFlight(lander)).toBe(false);
    world.camX = 4000;
    missiles.update(1 / 60, [lander], { x: 4000, y: 0, alive: true }, world, random);
    expect(missiles.inFlight(lander)).toBe(false);
  });

  it('destroy the ship they hit', () => {
    const world = new World();
    const play = new Play(world, new Blasts(world), seeded(2));
    play.start('planetoid');
    for (const l of play.landers) l.alive = false;
    play.ship.shield = 0;
    const m = play.missiles.missiles[0];
    if (!m) throw new Error('no missile');
    Object.assign(m, { alive: true, x: play.ship.x + 5, y: play.ship.y, vx: 0, vy: 0, life: 1 });
    play.checkHits();
    expect(play.ship.alive).toBe(false);
    expect(m.alive).toBe(false);
  });
});
