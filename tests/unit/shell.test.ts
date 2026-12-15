import { describe, expect, it } from 'vitest';
import { Blasts } from '../../src/game/Blasts';
import { Play } from '../../src/game/Play';
import { Settings } from '../../src/game/settings';
import { Shell, sweepProfile } from '../../src/game/Shell';
import { World } from '../../src/game/world';
import { tuning } from '../../src/tuning';
import { frame, memoryStore, seeded } from './helpers';

function setUp(showThemeNames = true): { world: World; play: Play; shell: Shell; settings: Settings; blasts: Blasts; store: ReturnType<typeof memoryStore> } {
  const world = new World();
  const blasts = new Blasts(world);
  const random = seeded(7);
  const play = new Play(world, blasts, random);
  const store = memoryStore();
  const settings = Settings.load('', store);
  const shell = new Shell(world, play, blasts, settings, store, random, showThemeNames);
  return { world, play, shell, settings, blasts, store };
}

const toHome = (shell: Shell): void => shell.update(1 / 60, frame({ pressed: ['menuSelect'] }));

describe('the shell', () => {
  it('starts on the splash screen, and any key or tap skips it', () => {
    const { shell } = setUp();
    expect(shell.mode).toBe('splash');
    shell.update(1 / 60, frame());
    expect(shell.mode).toBe('splash');
    shell.update(1 / 60, frame({ menuPick: 2 }));
    expect(shell.mode).toBe('home');
  });

  it('moves to the title screen when the splash time is up', () => {
    const { shell } = setUp();
    for (let t = 0; t < tuning.shell.splashTime + 0.1; t += 0.1) shell.update(0.1, frame());
    expect(shell.mode).toBe('home');
    expect(shell.titleShown).toBe(true);
  });

  it('starts a game when START is tapped, in Green Valley', () => {
    const { shell, play } = setUp();
    toHome(shell);
    shell.stepTheme();
    expect(shell.theme).toBe('ocean');
    shell.update(1 / 60, frame({ menuPick: 0 }));
    expect(shell.mode).toBe('play');
    expect(shell.theme).toBe('valley');
    expect(play.score.level).toBe(1);
    expect(shell.message?.text).toBe('READY PLAYER ONE');
  });

  it('switches the flight model and keys when their items are tapped, and remembers them', () => {
    const { shell, settings, store } = setUp();
    toHome(shell);
    shell.update(1 / 60, frame({ menuPick: 1 }));
    expect(settings.values.flightModel).toBe('classic');
    expect(shell.menuItems()[1]).toBe('FLIGHT - CLASSIC');
    shell.update(1 / 60, frame({ menuPick: 2 }));
    expect(settings.values.keyLayout).toBe('arrows');
    expect(shell.mode).toBe('home');
    expect(Settings.load('', store).values).toEqual({ flightModel: 'classic', keyLayout: 'arrows' });
  });

  it('moves through the menu with the keys and acts on Enter', () => {
    const { shell } = setUp();
    toHome(shell);
    shell.update(1 / 60, frame({ pressed: ['menuDown'] }));
    shell.update(1 / 60, frame({ pressed: ['menuDown'] }));
    expect(shell.menu).toBe(2);
    shell.update(1 / 60, frame({ pressed: ['menuDown'] }));
    expect(shell.menu).toBe(0);
    shell.update(1 / 60, frame({ pressed: ['menuSelect'] }));
    expect(shell.mode).toBe('play');
  });

  it('steps to the next theme on a tap away from the menu, or T, on the title screen and in play', () => {
    const { shell } = setUp();
    toHome(shell);
    const changes: string[] = [];
    shell.themeChanged.connect((t) => changes.push(t));
    shell.update(1 / 60, frame({ pressed: ['nextTheme'] }));
    expect(shell.theme).toBe('ocean');
    expect(shell.themeNote).toBeGreaterThan(0);
    shell.update(1 / 60, frame({ menuPick: 0 }));
    shell.update(1 / 60, frame({ pressed: ['nextTheme'] }));
    expect(shell.mode).toBe('play');
    expect(shell.theme).toBe('ocean');
    expect(changes).toEqual(['ocean', 'valley', 'ocean']);
  });

  it('shows the theme name only in test mode, so the player never sees it', () => {
    const published = setUp(false).shell;
    toHome(published);
    published.update(1 / 60, frame({ pressed: ['nextTheme'] }));
    expect(published.theme).toBe('ocean');
    expect(published.themeNote).toBe(0);
    const testing = setUp(true).shell;
    toHome(testing);
    testing.update(1 / 60, frame({ pressed: ['nextTheme'] }));
    expect(testing.themeNote).toBeGreaterThan(0);
  });

  it('shows a different theme on each there-and-back of attract mode', () => {
    const { shell } = setUp();
    toHome(shell);
    const seen: string[] = [shell.theme];
    shell.themeChanged.connect((t) => seen.push(t));
    const sweep = tuning.shell.sweepTime;
    for (let t = 0; t < sweep * 6; t += 0.1) shell.update(0.1, frame());
    expect(seen.length).toBeGreaterThanOrEqual(3);
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('moves the theme along the line-up every three levels, through real level clears', () => {
    const { shell, play } = setUp();
    toHome(shell);
    shell.update(1 / 60, frame({ menuPick: 0 }));
    expect(shell.mode).toBe('play');
    const clearLevel = (): void => {
      for (const l of play.landers) l.alive = false;
      for (const e of play.eggs) e.alive = false;
      play.swarm.clear();
      for (let t = 0; t < tuning.game.levelPause + 0.2; t += 0.1) shell.update(0.1, frame());
    };
    const started: number[] = [];
    play.levelStarted.connect((level) => started.push(level));
    clearLevel();
    expect(play.score.level).toBe(2);
    expect(play.landers.some((l) => l.alive)).toBe(true);
    expect(shell.theme).toBe('valley');
    clearLevel();
    clearLevel();
    expect(started).toEqual([2, 3, 4]);
    expect(shell.theme).toBe('ocean');
    expect(shell.message?.text).toBe('LEVEL 04');
  });

  it('keeps a theme the player picked until the line-up next moves', () => {
    const { shell, play } = setUp();
    toHome(shell);
    shell.update(1 / 60, frame({ menuPick: 0 }));
    shell.update(1 / 60, frame({ pressed: ['nextTheme'] }));
    expect(shell.theme).toBe('ocean');
    play.levelStarted.emit(2);
    expect(shell.theme).toBe('ocean');
    shell.update(1 / 60, frame({ pressed: ['nextTheme'] }));
    expect(shell.theme).toBe('glass');
    play.levelStarted.emit(4);
    expect(shell.theme).toBe('ocean');
    play.levelStarted.emit(7);
    expect(shell.theme).toBe('glass');
  });

  it('goes home on Escape and keeps the high score', () => {
    const { shell, play, store } = setUp();
    toHome(shell);
    shell.update(1 / 60, frame({ menuPick: 0 }));
    play.score.high = 123456;
    shell.update(1 / 60, frame({ pressed: ['home'] }));
    expect(shell.mode).toBe('home');
    expect(store.data.get('space-protector-high')).toBe('123456');
  });
});

describe('the attract sweep motion', () => {
  it('moves smoothly from end to end, with no jumps', () => {
    let prev = sweepProfile(0, tuning.shell.sweepRamp, tuning.shell.sweepPickup);
    expect(prev.pos).toBe(0);
    for (let i = 1; i <= 1000; i++) {
      const now = sweepProfile(i / 1000, tuning.shell.sweepRamp, tuning.shell.sweepPickup);
      expect(Math.abs(now.pos - prev.pos)).toBeLessThan(0.003);
      prev = now;
    }
    expect(prev.pos).toBeCloseTo(1, 6);
  });
});
