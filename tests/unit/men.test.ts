import { describe, expect, it } from 'vitest';
import { Blasts } from '../../src/game/Blasts';
import { Man } from '../../src/game/men';
import { Play } from '../../src/game/Play';
import { GROUND_Y, VH, World } from '../../src/game/world';
import { tuning } from '../../src/tuning';
import { frame, seeded } from './helpers';

const random = seeded(11);

/** Runs a man for a while, with the ship far away. */
function run(man: Man, seconds: number, ship: { x: number; alive: boolean } | null = null): void {
  for (let i = Math.round(seconds * 60); i > 0; i--) man.update(1 / 60, ship, random);
}

describe('the men', () => {
  it('parachute in from above the view: falling fast, then floating once the parachute opens', () => {
    const man = new Man();
    man.drop(1000, VH / 2 + 40, random);
    expect(man.state).toBe('dropping');
    expect(man.chute).toBe(0);
    const y0 = man.y;
    run(man, 0.2);
    const fast = (y0 - man.y) / 0.2;
    expect(fast).toBeCloseTo(tuning.men.fallSpeed, -1);
    // Down to where the parachute opens, then a little more.
    run(man, (man.y - GROUND_Y - tuning.men.openHeight) / tuning.men.fallSpeed + 0.4);
    expect(man.chute).toBe(1);
    const y1 = man.y;
    run(man, 0.2);
    expect((y1 - man.y) / 0.2).toBeCloseTo(tuning.men.floatSpeed, -1);
  });

  it('land within the READY message, bend their knees, then walk', () => {
    const man = new Man();
    man.drop(1000, VH / 2 + tuning.men.dropFrom + tuning.men.dropSpread, random);
    run(man, tuning.shell.startMessage);
    expect(man.state).not.toBe('dropping');
    expect(man.y).toBe(GROUND_Y);
    run(man, tuning.men.landTime);
    expect(man.state).toBe('walking');
  });

  it('walk slowly and turn round now and then', () => {
    const man = new Man();
    man.stand(1000, random);
    const x0 = man.x;
    run(man, 1);
    expect(Math.abs(man.x - x0)).toBeCloseTo(tuning.men.walkSpeed, 0);
    // Count the turns over a long walk: at least one in every longest gap, and none closer than the shortest.
    let turns = 0, last = man.facing;
    const seconds = (tuning.men.turnMin + tuning.men.turnExtra) * 4;
    for (let i = seconds * 60; i > 0; i--) {
      man.update(1 / 60, null, random);
      if (man.facing !== last) turns++;
      last = man.facing;
    }
    expect(turns).toBeGreaterThanOrEqual(4);
    expect(turns).toBeLessThanOrEqual(Math.ceil(seconds / tuning.men.turnMin));
  });

  it('wave once when the ship flies past, and stand still while waving', () => {
    const man = new Man();
    man.stand(1000, random);
    run(man, 0.1, { x: 1000 + 50, alive: true });
    expect(man.wave).toBeGreaterThan(0);
    const x = man.x;
    run(man, 0.5, { x: 1000 + 50, alive: true });
    expect(man.x).toBe(x);
    // Still near after the wave ends: no second wave until the ship has gone and come back.
    run(man, tuning.men.waveTime, { x: man.x + 50, alive: true });
    expect(man.wave).toBe(0);
  });

  it('wave again when the ship has gone and come back', () => {
    const man = new Man();
    man.stand(1000, random);
    run(man, 0.1, { x: 1000, alive: true });
    run(man, tuning.men.waveTime + 0.1, { x: 3000, alive: true });
    expect(man.wave).toBe(0);
    run(man, 0.1, { x: man.x, alive: true });
    expect(man.wave).toBeGreaterThan(0);
  });

  it('come down in real time, so slow motion never keeps them in the air', () => {
    const man = new Man();
    man.drop(1000, VH / 2 + tuning.men.dropFrom + tuning.men.dropSpread, random);
    // Game time at a fifth of the speed, real time as normal.
    for (let i = Math.round(tuning.shell.startMessage * 60); i > 0; i--) man.update(1 / 300, null, random, 1 / 60);
    expect(man.state).not.toBe('dropping');
  });

  it('do not wave at a lost ship', () => {
    const man = new Man();
    man.stand(1000, random);
    run(man, 0.1, { x: 1000, alive: false });
    expect(man.wave).toBe(0);
  });
});

describe('the men in play', () => {
  function setUp(): Play {
    const world = new World();
    const play = new Play(world, new Blasts(world), seeded(3));
    return play;
  }

  it('stand on the title screen, and parachute in when a game starts', () => {
    const play = setUp();
    play.toHome();
    expect(play.men.every((m) => m.state === 'walking')).toBe(true);
    play.start('planetoid');
    expect(play.men).toHaveLength(tuning.men.count);
    expect(play.men.every((m) => m.state === 'dropping' && m.y > VH / 2)).toBe(true);
  });

  it('parachute in again at the next level', () => {
    const play = setUp();
    play.start('planetoid');
    // Clear the field first, so no lander comes for a man while they land.
    for (const l of play.landers) l.alive = false;
    for (const e of play.eggs) e.alive = false;
    for (let i = 0; i < 4 * 60; i++) play.updateField(1 / 60, true);
    expect(play.men.every((m) => m.state === 'walking')).toBe(true);
    play.ship.flyIn = 0;
    play.ship.shield = 99;
    const level = play.score.level;
    for (let i = 0; i < (tuning.game.levelPause + 0.2) * 60; i++) play.updatePlay(1 / 60, frame(), 'planetoid', 'planetoid');
    expect(play.score.level).toBe(level + 1);
    expect(play.men.every((m) => m.state === 'dropping')).toBe(true);
  });

  it('stand again with no parachute when the game goes back to the title screen', () => {
    const play = setUp();
    play.start('planetoid');
    play.toHome();
    expect(play.men.every((m) => m.state === 'walking' && m.y === GROUND_Y && m.landed > tuning.men.crumpleTime)).toBe(true);
  });

  it('are spread round the world', () => {
    const play = setUp();
    play.start('planetoid');
    const xs = play.men.map((m) => m.x).sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) expect((xs[i] ?? 0) - (xs[i - 1] ?? 0)).toBeGreaterThan(100);
  });
});
