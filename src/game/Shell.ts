/**
 * The shell: the screens around the game, and which backdrop theme shows.
 * Its rules, with no drawing.
 *
 * - Splash: "ShalliGames presents", then the title screen. Any key or tap skips it.
 * - Title screen (home): the menu, and attract mode. The camera sweeps to and fro
 *   across the world. Far blasts go off behind the title letters, and each sweep
 *   shows a different theme.
 * - Play: a new game starts in Green Valley. The theme moves along the line-up
 *   every three levels.
 * - Game over: after the last ship, GAME OVER builds itself out of the 3D
 *   letters while the invaders fly on, then the title screen returns.
 *
 * The nextTheme action (T, or a tap away from the menu) steps to the next theme,
 * on the title screen or in play.
 */
import { Signal } from '../core/signal';
import type { Action, ActionFrame } from '../input/actions';
import { LINEUP, nextTheme, type ThemeId, themeForLevel } from '../themes/themes';
import { tuning } from '../tuning';
import type { BlastSize, Blasts } from './Blasts';
import type { Random } from './invaders';
import type { Play } from './Play';
import type { Settings } from './settings';
import { FLIGHT_MODEL_LABELS } from './settings';
import { KEY_LAYOUT_LABELS } from '../input/keyLayouts';
import { PF, rel, VH, VW, WORLD, type World, wrapX } from './world';

export type ShellMode = 'splash' | 'home' | 'play' | 'over';

/** A title letter, standing at its place across the world. */
export interface TitleLetter {
  ch: string;
  x: number;
}

export const TITLE = 'SPACE PROTECTOR';

/** The title letters, spread across most of the world with space at each end. */
export function titleLetters(): TitleLetter[] {
  return [...TITLE].flatMap((ch, i) => (ch === ' ' ? [] : [{ ch, x: WORLD * 0.09 + ((i + 0.5) * WORLD * 0.82) / TITLE.length }]));
}

/** A message across the middle of the view, such as the level number. */
export interface ShellMessage {
  text: string;
  sub: string | null;
  /** Time left. It fades over the last half second. */
  time: number;
}

/** The high score is remembered between visits, like the settings. */
export interface HighScoreStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const HIGH_KEY = 'space-protector-high';

/** The explosion keys on the title screen, and the blast each sets off. */
const NEAR_BLASTS: ReadonlyArray<readonly [Action, BlastSize]> = [
  ['blastSmall', 'small'],
  ['blastMedium', 'medium'],
  ['blastBig', 'big'],
];

/**
 * One sweep's motion, for u from 0 to 1: position from 0 to 1, and speed in sweeps per unit of u.
 * The speed rises over the first `ramp` of the sweep, holds, then falls over the last `ramp`.
 * `pickup` shapes the rise: 1 is a straight line, and higher picks up quicker, then eases into top speed.
 */
export function sweepProfile(u: number, ramp: number, pickup: number): { pos: number; speed: number } {
  const r = Math.min(0.5, Math.max(0.001, ramp)), p = Math.max(1, pickup), top = 1 / (1 - (2 * r) / (p + 1));
  const rise = (x: number): number => top * (x - (r / (p + 1)) * (1 - (1 - x / r) ** (p + 1)));
  const v = (x: number): number => top * (1 - (1 - x / r) ** p);
  if (u < r) return { pos: rise(u), speed: v(u) };
  if (u > 1 - r) return { pos: 1 - rise(1 - u), speed: v(1 - u) };
  return { pos: top * ((r * p) / (p + 1) + u - r), speed: top };
}

export class Shell {
  mode: ShellMode = 'splash';
  /** Time in this mode. */
  t = 0;
  /** The menu item picked, from 0. */
  menu = 0;
  message: ShellMessage | null = null;
  theme: ThemeId = LINEUP[0];
  /** How long the theme name has left to show. It stays 0 outside test mode, so the player never sees the name. */
  themeNote = 0;
  readonly title = titleLetters();
  /** Emitted with the new theme when the theme changes. */
  readonly themeChanged = new Signal<ThemeId>();

  #attract = 0;
  #themeSweep = 0;
  #homeBlast = 0.5;
  #homeCamV = 0;
  readonly #world: World;
  readonly #play: Play;
  readonly #blasts: Blasts;
  readonly #settings: Settings;
  readonly #random: Random;
  readonly #store: HighScoreStore | null;
  readonly #showThemeNames: boolean;

  constructor(world: World, play: Play, blasts: Blasts, settings: Settings, store: HighScoreStore | null = null, random: Random = Math.random, showThemeNames = false) {
    this.#world = world;
    this.#play = play;
    this.#blasts = blasts;
    this.#settings = settings;
    this.#store = store;
    this.#random = random;
    this.#showThemeNames = showThemeNames;
    try {
      play.score.high = Math.max(play.score.high, Number(store?.getItem(HIGH_KEY)) || 0);
    } catch {
      // A blocked store: start from the default high score.
    }
    play.levelStarted.connect((level) => {
      // The theme moves only where the line-up moves, every few levels. Between those
      // levels, a theme the player picked with a tap or T stays.
      const per = tuning.game.levelsPerTheme;
      const theme = themeForLevel(level, per);
      if (theme !== themeForLevel(level - 1, per) && theme !== this.theme) this.setTheme(theme);
      this.message = { text: `LEVEL ${pad(level, 2)}`, sub: `HIGH ${pad(play.score.high, 6)}`, time: tuning.shell.levelMessage };
    });
    play.gameOver.connect(() => {
      this.mode = 'over';
      this.t = 0;
      this.message = null;
      this.#saveHigh();
    });
    // The splash screen starts with the title screen's field, but no title letters.
    play.toHome();
  }

  /** The menu's items, as the title screen shows them. */
  menuItems(): string[] {
    const v = this.#settings.values;
    return ['START', `FLIGHT - ${FLIGHT_MODEL_LABELS[v.flightModel]}`, `KEYS - ${KEY_LAYOUT_LABELS[v.keyLayout]}`];
  }

  /** True while the title letters stand in the world. */
  get titleShown(): boolean {
    return this.mode === 'home';
  }

  setTheme(theme: ThemeId): void {
    this.theme = theme;
    if (this.#showThemeNames) this.themeNote = tuning.shell.themeNote;
    this.themeChanged.emit(theme);
  }

  /** Steps to the next theme along the line-up. On the title screen, attract mode carries on from there. */
  stepTheme(): void {
    const theme = nextTheme(this.theme);
    this.#attract = LINEUP.indexOf(theme);
    this.setTheme(theme);
  }

  goHome(): void {
    this.mode = 'home';
    this.t = 0;
    this.#themeSweep = 0;
    this.#play.toHome();
  }

  startGame(): void {
    this.mode = 'play';
    this.t = 0;
    this.#blasts.clearFar();
    if (this.theme !== LINEUP[0]) this.setTheme(LINEUP[0]);
    this.#play.start(this.#settings.values.flightModel);
    this.message = { text: 'READY PLAYER ONE', sub: 'LEVEL 01', time: tuning.shell.startMessage };
  }

  update(realDt: number, frame: ActionFrame): void {
    const s = tuning.shell;
    const world = this.#world;
    this.t += realDt;
    this.themeNote = Math.max(0, this.themeNote - realDt);
    if (this.message) {
      this.message.time -= realDt;
      if (this.message.time <= 0) this.message = null;
    }

    if (this.mode === 'splash') {
      world.camX = wrapX(world.camX + s.splashDrift * realDt);
      if (this.t > s.splashTime || frame.anyPressed) this.goHome();
    } else if (this.mode === 'home') {
      this.#updateHome(realDt, frame);
    } else if (this.mode === 'over') {
      const g = tuning.game;
      if (this.t > g.gameOverTime || frame.pressed('home') || (this.t > g.gameOverSkip && frame.anyPressed)) this.goHome();
    } else {
      if (frame.pressed('home')) {
        this.#saveHigh();
        this.goHome();
        return;
      }
      if (frame.pressed('nextTheme')) this.stepTheme();
      this.#play.updatePlay(realDt, frame, this.#settings.values.flightModel, this.#settings.values.keyLayout);
    }
  }

  /** Fires the far blasts behind the letters, and handles the menu and the explosion keys. */
  #updateHome(realDt: number, frame: ActionFrame): void {
    const s = tuning.shell;
    const world = this.#world;
    const random = this.#random;
    // The camera sweeps between the first letter and the last, each in turn centred on screen.
    // It starts on the S of SPACE, moving right. Each sweep picks up quickly, eases into a steady
    // cruise, then eases out of it and slows into the turn.
    const first = this.title[0]?.x ?? 0, last = this.title[this.title.length - 1]?.x ?? 0;
    const span = last - first, sweeps = this.t / s.sweepTime, index = Math.floor(sweeps);
    const { pos, speed } = sweepProfile(sweeps - index, s.sweepRamp, s.sweepPickup);
    const direction = index % 2 === 0 ? 1 : -1;
    world.camX = wrapX(direction > 0 ? first + span * pos : last - span * pos);
    this.#homeCamV = (direction * span * speed) / s.sweepTime;
    // The theme changes once per there-and-back, as the camera sets off again from the S.
    if (index > 0 && index % 2 === 0 && index !== this.#themeSweep) {
      this.#themeSweep = index;
      this.#attract = (this.#attract + 1) % LINEUP.length;
      this.setTheme(LINEUP[this.#attract] ?? LINEUP[0]);
      this.#blasts.clearFar();
    }

    this.#homeBlast -= realDt;
    if (this.#homeBlast < 0) {
      this.#homeBlast = s.homeBlastEvery + random() * s.homeBlastExtra;
      this.#farBlastBehindLetter(random() < 0.7 ? 'huge' : 'big');
    }
    for (const [action, size] of NEAR_BLASTS) {
      if (frame.pressed(action)) this.#blasts.boom(size, world.camX + (random() - 0.5) * VW * 0.7, (random() - 0.3) * VH * 0.5);
    }
    if (frame.pressed('blastHuge')) this.#farBlastBehindLetter('huge');

    const items = this.menuItems().length;
    if (frame.pressed('menuDown')) this.menu = (this.menu + 1) % items;
    if (frame.pressed('menuUp')) this.menu = (this.menu + items - 1) % items;
    if (frame.menuPick !== null && frame.menuPick < items) {
      this.menu = frame.menuPick;
      this.#choose();
    } else if (frame.pressed('menuSelect')) this.#choose();
    else if (frame.pressed('nextTheme')) this.stepTheme();
  }

  #choose(): void {
    if (this.menu === 0) this.startGame();
    else if (this.menu === 1) this.#settings.switchFlightModel();
    else this.#settings.switchKeyLayout();
  }

  /**
   * A far blast aimed behind a title letter on screen. The letter moves at full
   * speed and the far plane more slowly, so the blast is placed where the letter
   * will be about a second later.
   */
  #farBlastBehindLetter(size: BlastSize): void {
    const world = this.#world;
    const visible = this.title.filter((t) => Math.abs(rel(t.x, world.camX)) < VW / 2 - 100);
    const letter = visible[Math.floor(this.#random() * visible.length)];
    if (!letter) return;
    const sx = rel(letter.x, world.camX) - this.#homeCamV * (1 - PF) + (this.#random() - 0.5) * 120;
    this.#blasts.boom(size, world.camX * PF + sx, -165 + this.#random() * 85, [0xffc21f, 0xff8a2a, 0xff4fa8], 'far');
  }

  #saveHigh(): void {
    try {
      this.#store?.setItem(HIGH_KEY, String(this.#play.score.high));
    } catch {
      // A blocked store: the high score lasts for this visit only.
    }
  }
}


/** A number with leading zeros. */
export function pad(n: number, width: number): string {
  return String(n).padStart(width, '0');
}
