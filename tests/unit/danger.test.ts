import { describe, expect, it } from 'vitest';
import { Blasts } from '../../src/game/Blasts';
import { Play } from '../../src/game/Play';
import { Settings } from '../../src/game/settings';
import { Shell } from '../../src/game/Shell';
import { World } from '../../src/game/world';
import { tuning } from '../../src/tuning';
import { slot } from '../../src/view/ConsoleView';
import { frame, memoryStore, seeded } from './helpers';

function setUp(): { world: World; play: Play; shell: Shell; store: ReturnType<typeof memoryStore> } {
  const world = new World();
  const blasts = new Blasts(world);
  const random = seeded(5);
  const play = new Play(world, blasts, random);
  const store = memoryStore();
  const shell = new Shell(world, play, blasts, Settings.load('', store), store, random);
  shell.startGame();
  // Clear the field, and let the fly-in and the shield run out.
  for (const l of play.landers) l.alive = false;
  for (const e of play.eggs) e.alive = false;
  play.ship.flyIn = 0;
  play.ship.shield = 0;
  return { world, play, shell, store };
}

/** Puts a lander right on the ship. */
function ram(play: Play): void {
  const lander = play.landers[0];
  if (!lander) throw new Error('no landers');
  Object.assign(lander, { alive: true, x: play.ship.x, xd: play.ship.x, y: play.ship.y, vx: 0, baseY: play.ship.y });
}

const run = (shell: Shell, seconds: number, step = 1 / 30): void => {
  for (let t = 0; t < seconds; t += step) shell.update(step, frame());
};

describe('danger', () => {
  it('destroys the ship and the lander it touches', () => {
    const { play } = setUp();
    const lost: Array<{ x: number; y: number }> = [];
    play.shipLost.connect((p) => lost.push(p));
    ram(play);
    play.checkHits();
    expect(play.ship.alive).toBe(false);
    expect(play.landers[0]?.alive).toBe(false);
    expect(play.score.ships).toBe(tuning.game.ships - 1);
    expect(lost).toHaveLength(1);
  });

  it('leaves the ship alone when nothing is near', () => {
    const { play } = setUp();
    const lander = play.landers[0];
    if (!lander) throw new Error('no landers');
    Object.assign(lander, { alive: true, x: play.ship.x + 200, xd: play.ship.x + 200, y: play.ship.y });
    play.checkHits();
    expect(play.ship.alive).toBe(true);
  });

  it('a swarm dart touching the ship destroys it too', () => {
    const { play } = setUp();
    const dart = play.swarm.darts[0];
    if (!dart) throw new Error('no darts');
    Object.assign(dart, { alive: true, x: play.ship.x + 10, y: play.ship.y + 4 });
    play.checkHits();
    expect(play.ship.alive).toBe(false);
  });

  it('a rammed egg does not hatch', () => {
    const { play } = setUp();
    const egg = play.eggs[0];
    if (!egg) throw new Error('no eggs');
    Object.assign(egg, { alive: true, x: play.ship.x, y: play.ship.y });
    play.checkHits();
    expect(play.ship.alive).toBe(false);
    expect(play.swarm.darts.some((d) => d.alive)).toBe(false);
  });

  it('the shield protects the ship', () => {
    const { play } = setUp();
    play.ship.shield = 1;
    ram(play);
    play.checkHits();
    expect(play.ship.alive).toBe(true);
  });

  it('slows time for a moment after the ship is lost', () => {
    const { world, play, shell } = setUp();
    ram(play);
    run(shell, 0.1);
    expect(world.timeScale).toBe(tuning.danger.slowMotion);
    run(shell, tuning.danger.slowTime);
    expect(world.timeScale).toBe(1);
  });

  it('flies in the next ship where the last was lost, with a shield', () => {
    const { play, shell } = setUp();
    const x = play.ship.x;
    ram(play);
    run(shell, 0.1);
    expect(play.ship.alive).toBe(false);
    run(shell, tuning.danger.nextShipDelay);
    expect(play.ship.alive).toBe(true);
    expect(play.ship.shield).toBeGreaterThan(tuning.danger.shieldTime);
    expect(Math.abs(play.ship.x - x)).toBeLessThan(tuning.view.width);
    expect(shell.mode).toBe('play');
  });

  it('keeps unused smart bombs for the next ship, without topping them up', () => {
    const { world, play, shell } = setUp();
    play.bomb.throw(play.ship, world, play.score);
    expect(play.score.bombs).toBe(tuning.smartBombs - 1);
    run(shell, 1);
    ram(play);
    run(shell, tuning.danger.nextShipDelay + 0.2);
    expect(play.ship.alive).toBe(true);
    expect(play.score.bombs).toBe(tuning.smartBombs - 1);
  });

  it('shows GAME OVER after the last ship, saves the high score, then returns to the title screen', () => {
    const { play, shell, store } = setUp();
    play.score.score = play.score.high + 10;
    play.score.shown = play.score.score;
    play.score.roll(true);
    for (let i = 0; i < tuning.game.ships; i++) {
      play.ship.shield = 0;
      ram(play);
      run(shell, 0.1);
      run(shell, tuning.danger.nextShipDelay);
    }
    expect(play.score.ships).toBe(0);
    expect(shell.mode).toBe('over');
    expect(Number(store.data.get('space-protector-high'))).toBe(play.score.high);
    // A key does not skip the letters building.
    shell.update(1 / 30, frame({ pressed: ['fire'] }));
    expect(shell.mode).toBe('over');
    run(shell, tuning.game.gameOverTime);
    expect(shell.mode).toBe('home');
  });
});

describe('danger, the awkward moments', () => {
  it('Escape during a loss, then a new game, starts clean', () => {
    const { world, play, shell } = setUp();
    ram(play);
    run(shell, 0.1);
    shell.update(1 / 30, frame({ pressed: ['home'] }));
    expect(shell.mode).toBe('home');
    expect(world.timeScale).toBe(1);
    shell.startGame();
    expect(play.ship.alive).toBe(true);
    expect(play.score.ships).toBe(tuning.game.ships);
    run(shell, 0.5);
    expect(world.timeScale).toBe(1);
  });

  it('a ship lost while a smart bomb flies keeps the bomb in slow motion, then hands back', () => {
    const { world, play, shell } = setUp();
    play.bomb.throw(play.ship, world, play.score);
    play.loseShip();
    run(shell, 0.1);
    expect(world.timeScale).toBe(tuning.bomb.slowMotion);
    // Step the field too, so the bomb flies and goes off.
    for (let t = 0; t < tuning.bomb.throwTime + tuning.danger.slowTime + 0.2; t += 1 / 30) {
      shell.update(1 / 30, frame());
      play.updateField(1 / 30, true);
    }
    expect(play.bomb.active).toBe(false);
    expect(world.timeScale).toBe(1);
  });

  it('ramming the last invader clears the level once the next ship is in', () => {
    const { play, shell } = setUp();
    ram(play);
    run(shell, 0.1);
    expect(play.cleared).toBe(true);
    run(shell, tuning.game.levelPause);
    expect(play.score.level).toBe(1);
    run(shell, tuning.danger.nextShipDelay + tuning.game.levelPause + 0.2);
    expect(play.score.level).toBe(2);
  });

  it('a key ends GAME OVER once the letters have built', () => {
    const { play, shell } = setUp();
    play.score.ships = 1;
    ram(play);
    run(shell, tuning.danger.nextShipDelay + 0.2);
    expect(shell.mode).toBe('over');
    run(shell, tuning.game.gameOverSkip + 0.05);
    shell.update(1 / 30, frame({ pressed: ['fire'] }));
    expect(shell.mode).toBe('home');
  });
});

describe('the console rows', () => {
  it('sit in one row for three or fewer, and two rows of three above that', () => {
    const one = [0, 1, 2].map((i) => slot(i, 3, 100, 50));
    expect(new Set(one.map((p) => p.y)).size).toBe(1);
    expect(one.map((p) => p.x)).toEqual([50, 100, 150]);
    const two = [0, 1, 2, 3, 4].map((i) => slot(i, 5, 100, 50));
    expect(new Set(two.map((p) => p.y)).size).toBe(2);
    expect(two[3]?.x).toBe(75);
    expect(two[4]?.x).toBe(125);
  });
});

describe('lives', () => {
  it('starts with three ships and three smart bombs', () => {
    const { play } = setUp();
    expect(play.score.ships).toBe(3);
    expect(play.score.bombs).toBe(3);
  });

  it('gives one more ship and smart bomb when the biome changes, and not between', () => {
    const { play, shell } = setUp();
    const clear = (): void => {
      // This test is about lives, not hits: keep the idle ship shielded from new landers.
      play.ship.shield = 99;
      for (const l of play.landers) l.alive = false;
      for (const e of play.eggs) e.alive = false;
      run(shell, tuning.game.levelPause + 0.1);
    };
    clear();
    expect(play.score.level).toBe(2);
    expect(play.score.ships).toBe(3);
    clear();
    clear();
    expect(play.score.level).toBe(4);
    expect(play.score.ships).toBe(4);
    expect(play.score.bombs).toBe(4);
  });

  it('never goes above six ships or six bombs', () => {
    const { play } = setUp();
    for (let i = 0; i < 10; i++) play.score.gainBiome();
    expect(play.score.ships).toBe(tuning.game.maxShips);
    expect(play.score.bombs).toBe(tuning.game.maxBombs);
  });

  it('points never bring an extra ship', () => {
    const { play, shell } = setUp();
    play.score.score = 50000;
    run(shell, 0.5);
    expect(play.score.ships).toBe(3);
  });
});
