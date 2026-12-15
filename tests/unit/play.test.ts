import { describe, expect, it } from 'vitest';
import { Blasts, type BlastRequest } from '../../src/game/Blasts';
import { morseOn, morseSequence, Swarm } from '../../src/game/invaders';
import { Play } from '../../src/game/Play';
import { World } from '../../src/game/world';
import { tuning } from '../../src/tuning';
import { seeded } from './helpers';

function setUp(): { world: World; play: Play; booms: BlastRequest[] } {
  const world = new World();
  const blasts = new Blasts(world);
  const booms: BlastRequest[] = [];
  blasts.boomed.connect((b) => booms.push(b));
  const play = new Play(world, blasts, seeded(3));
  play.start('planetoid');
  return { world, play, booms };
}

describe('the laser', () => {
  it('hits a lander ahead of the ship, but not one behind it', () => {
    const { play, booms } = setUp();
    const [ahead, behind] = play.landers;
    for (const l of play.landers) l.alive = false;
    for (const e of play.eggs) e.alive = false;
    if (!ahead || !behind) throw new Error('no landers');
    Object.assign(ahead, { alive: true, x: play.ship.x + 300, xd: play.ship.x + 300, y: play.ship.y });
    Object.assign(behind, { alive: true, x: play.ship.x - 300, xd: play.ship.x - 300, y: play.ship.y });
    play.fire();
    expect(ahead.alive).toBe(false);
    expect(behind.alive).toBe(true);
    expect(play.score.score).toBe(tuning.landers.score);
    expect(booms[0]?.size).toBe('small');
  });

  it('hatches the swarm from a shot egg', () => {
    const { play } = setUp();
    for (const l of play.landers) l.alive = false;
    const egg = play.eggs[0];
    if (!egg) throw new Error('no egg');
    Object.assign(egg, { alive: true, x: play.ship.x + 200, y: play.ship.y });
    play.fire();
    expect(egg.alive).toBe(false);
    expect(play.swarm.darts.filter((d) => d.alive)).toHaveLength(tuning.eggs.hatch);
  });
});

describe('the smart bomb', () => {
  it('slows the game, then destroys every invader on screen', () => {
    const { world, play, booms } = setUp();
    play.ship.flyIn = 0;
    world.camX = play.ship.x;
    const near = play.landers[0], far = play.landers[1];
    if (!near || !far) throw new Error('no landers');
    Object.assign(near, { alive: true, x: world.camX + 100, xd: world.camX + 100, y: 0 });
    Object.assign(far, { alive: true, x: world.camX + tuning.view.width * 2, xd: world.camX + tuning.view.width * 2, y: 0 });
    const used: number[] = [];
    play.bomb.used.connect((n) => used.push(n));
    play.bomb.throw(play.ship, world, play.score);
    expect(world.timeScale).toBe(tuning.bomb.slowMotion);
    expect(play.score.bombs).toBe(tuning.smartBombs - 1);
    expect(used).toEqual([tuning.smartBombs - 1]);
    for (let t = 0; t < 2; t += 1 / 60) play.bomb.update(1 / 60, world, new Blasts(world), play.targets(), play.kill);
    expect(world.timeScale).toBe(1);
    expect(near.alive).toBe(false);
    expect(far.alive).toBe(true);
    expect(booms.some((b) => b.size === 'small')).toBe(true);
  });
});

describe('the swarm', () => {
  it('chases the ship', () => {
    const swarm = new Swarm();
    swarm.hatch(1000, 0, seeded(5));
    const target = { x: 1600, y: 100 };
    const before = swarm.darts.filter((d) => d.alive).reduce((s, d) => s + d.x, 0);
    for (let i = 0; i < 60; i++) swarm.update(1 / 60, target);
    const after = swarm.darts.filter((d) => d.alive).reduce((s, d) => s + d.x, 0);
    expect(after).toBeGreaterThan(before);
  });
});

describe('the egg light', () => {
  it('spells PROTECTOR in Morse, starting with a light on', () => {
    const seq = morseSequence('PROTECTOR');
    expect(seq[0]).toEqual([1, 1]);
    expect(morseOn(0)).toBe(true);
    const total = seq.reduce((s, [, n]) => s + n, 0);
    expect(seq.at(-1)?.[1]).toBe(7);
    expect(total).toBeGreaterThan(50);
  });
});
