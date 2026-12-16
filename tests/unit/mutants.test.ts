import { describe, expect, it } from 'vitest';
import { Abductions } from '../../src/game/Abductions';
import { Blasts } from '../../src/game/Blasts';
import { Lander } from '../../src/game/invaders';
import { Man } from '../../src/game/men';
import { Missiles } from '../../src/game/Missiles';
import { Play } from '../../src/game/Play';
import { rel, World } from '../../src/game/world';
import { tuning } from '../../src/tuning';
import { seeded } from './helpers';

const STEP = 1 / 60;

/** A mutant at x 1000, height 0. */
function mutant(): Lander {
  const l = new Lander();
  l.spawn(seeded(3));
  Object.assign(l, { x: 1000, xd: 1000, y: 0, vx: 20 });
  l.mutate();
  return l;
}

describe('mutants', () => {
  it('are what a lander becomes when it escapes with its man', () => {
    const world = new World();
    const play = new Play(world, new Blasts(world), seeded(4));
    play.start('planetoid');
    const lander = play.landers[0];
    if (!lander) throw new Error('no lander');
    expect(lander.mutant).toBe(false);
    play.abductions.escaped.emit(lander);
    expect(lander.mutant).toBe(true);
  });

  it('head for the ship far faster than it cruises, so they can run it down from behind', () => {
    const l = mutant(), random = seeded(9);
    const ship = { x: 1000 + 3000, y: 0, alive: true };
    expect(tuning.mutants.speed).toBeGreaterThan(tuning.ship.cruise * 3);
    const gap = Math.abs(rel(ship.x, l.xd));
    for (let i = 0; i < 60; i++) l.hunt(STEP, ship, random);
    const closed = gap - Math.abs(rel(ship.x, l.xd));
    expect(closed).toBeGreaterThan(tuning.mutants.speed * (1 - tuning.mutants.surge) - 5);
    expect(closed).toBeLessThan(tuning.mutants.speed * (1 + tuning.mutants.surge) + 5);
  });

  it('turn round to chase a ship that has passed them', () => {
    const l = mutant(), random = seeded(10);
    l.vx = tuning.mutants.speed;
    const ship = { x: 600, y: 0, alive: true };
    for (let i = 0; i < 30; i++) l.hunt(STEP, ship, random);
    expect(l.vx).toBeLessThan(0);
  });

  it('move erratically: sudden jinks up and down, and changes of speed', () => {
    const l = mutant(), random = seeded(11);
    const ship = { x: 1000 + 20000, y: 0, alive: true };
    const ys: number[] = [], speeds = new Set<number>();
    let turns = 0, lastDy = 0;
    for (let i = 0; i < 6 * 60; i++) {
      const y = l.y;
      l.hunt(STEP, ship, random);
      ys.push(l.y);
      speeds.add(Math.round(Math.abs(l.vx)));
      const dy = Math.sign(l.y - y);
      if (dy !== 0 && lastDy !== 0 && dy !== lastDy) turns++;
      if (dy !== 0) lastDy = dy;
    }
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(tuning.mutants.jinkHeight);
    expect(turns).toBeGreaterThanOrEqual(3);
    expect(speeds.size).toBeGreaterThan(5);
  });

  it('lunge at the ship, level with it, once close', () => {
    const l = mutant(), random = seeded(12);
    l.y = 60;
    const ship = { x: 1000 + 150, y: 0, alive: true };
    for (let i = 0; i < 10; i++) l.hunt(STEP, ship, random);
    expect(Math.abs(l.y - ship.y)).toBeLessThan(5);
  });

  it('carry on the way they were going when there is no ship', () => {
    const l = mutant();
    l.vx = -5;
    l.hunt(STEP, null, seeded(13));
    expect(l.vx).toBeLessThan(-tuning.mutants.speed * (1 - tuning.mutants.surge) + 1);
  });

  it('never fire missiles, never take men, and are not steered by the flock', () => {
    const l = mutant();
    const world = new World();
    world.camX = 1000;
    l.fireIn = 0;
    const missiles = new Missiles();
    missiles.update(STEP, [l], { x: 1000, y: 0, alive: true }, world, seeded(1));
    expect(missiles.inFlight(l)).toBe(false);
    const man = new Man();
    man.stand(1000, seeded(2));
    l.y = 60;
    new Abductions(seeded(5)).update(STEP, [l], [man], null, 1);
    expect(man.state).toBe('walking');
    expect(l.mode).toBe('flying');
  });

  it('destroy the ship when they ram it, and are destroyed too, for 150 points', () => {
    const world = new World();
    const play = new Play(world, new Blasts(world), seeded(6));
    play.start('planetoid');
    for (const l of play.landers) l.alive = false;
    const l = play.landers[0];
    if (!l) throw new Error('no lander');
    l.spawn(seeded(7));
    l.mutate();
    Object.assign(l, { x: play.ship.x, xd: play.ship.x, y: play.ship.y });
    play.ship.shield = 0;
    play.ship.flyIn = 0;
    const score = play.score.score;
    play.checkHits();
    expect(play.ship.alive).toBe(false);
    expect(l.alive).toBe(false);
    expect(play.score.score - score).toBe(tuning.mutants.score);
  });

  it('come back as plain landers at the next level', () => {
    const l = mutant();
    l.spawn(seeded(8));
    expect(l.mutant).toBe(false);
  });
});
