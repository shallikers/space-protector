/**
 * The game, put together: the root of the tree.
 *
 *   SpaceProtector
 *   ├── InputLayer            keys and taps, turned into actions
 *   ├── Shell (rules)         splash, title screen, play, themes
 *   │   └── Play (rules)      ship, camera, invaders, swarm, men, laser, bomb, score
 *   ├── Blasts (rules)        ── boomed ──▶ ExplosionsView (near and far)
 *   └── Views
 *       ├── BackdropView      sky, ranges, sea, districts, ground (2D)
 *       ├── PlayView          the 3D models of play
 *       ├── ConsoleView       spare ships and dynamite (3D)
 *       ├── HudView           frame, console and radar (2D)
 *       └── OverlayView       scores, menu and messages (2D)
 *
 * Each frame: read the actions, step the rules, then draw every view.
 * The rules never draw, and the views never change the rules.
 */
import * as THREE from 'three';
import { BackdropView } from '../backdrop/BackdropView';
import { FrameClock } from '../core/frameClock';
import { Blasts } from '../game/Blasts';
import { missileSpeed } from '../game/Missiles';
import { Play } from '../game/Play';
import { Settings } from '../game/settings';
import { Shell } from '../game/Shell';
import { isTestMode } from '../game/testMode';
import { relF, rel, VH, VW, WORLD, World, wrapX } from '../game/world';
import { HudView } from '../hud/HudView';
import { OverlayView } from '../hud/OverlayView';
import { STAGE_W, CONSOLE_H } from '../hud/layout';
import { InputLayer } from '../input/InputLayer';
import { THEMES } from '../themes/themes';
import { tuning } from '../tuning';
import { ConsoleView } from '../view/ConsoleView';
import { ExplosionsView } from '../view/ExplosionsView';
import { addLights, makeRenderer, setupColour } from '../view/materials';
import { PlayView } from '../view/PlayView';
import { Stage } from './Stage';

/** What the browser tests can read about the game. */
export interface GameSnapshot {
  mode: string;
  menu: number;
  menuItems: string[];
  theme: string;
  themeName: string;
  themeNote: number;
  flightModel: string;
  keyLayout: string;
  level: number;
  score: number;
  shipX: number;
  shipY: number;
  cameraX: number;
  worldWidth: number;
  landersAlive: number;
  mutants: number;
  missilesInFlight: number;
  ships: number;
  bombs: number;
  shipAlive: boolean;
  menDropping: number;
  menAlive: number;
  menCarried: number;
  menCaught: number;
  frames: number;
  stageScale: number;
}

export class SpaceProtector {
  readonly world = new World();
  readonly blasts = new Blasts(this.world);
  readonly play: Play;
  readonly shell: Shell;
  readonly settings: Settings;
  readonly input: InputLayer;
  readonly stage: Stage;
  #frames = 0;
  #last = 0;
  /** Smooths the frame times, so fast scrolling does not shudder. */
  readonly #clock = new FrameClock();
  #wasPlaying = false;
  readonly #draw: () => void;
  readonly #updateViews: (realDt: number, now: number) => void;

  constructor(root: HTMLElement) {
    const store = safeStorage();
    this.settings = Settings.load(window.location.search, store);
    this.play = new Play(this.world, this.blasts);
    const testMode = isTestMode(window.location.search, import.meta.env.DEV);
    this.shell = new Shell(this.world, this.play, this.blasts, this.settings, store, Math.random, testMode);
    this.stage = new Stage(root);
    this.input = new InputLayer(this.settings.values.keyLayout, window, this.stage);
    this.settings.changed.connect((v) => {
      this.input.layout = v.keyLayout;
    });

    setupColour();
    const cv = this.stage.canvases;
    const ctx = (c: HTMLCanvasElement): CanvasRenderingContext2D => {
      const context = c.getContext('2d');
      if (!context) throw new Error('This browser cannot draw on a canvas');
      return context;
    };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const renderer = makeRenderer(cv.gl, VW, VH, dpr);
    // Soft particles need no extra resolution, so the far blasts render at one pixel per pixel.
    const farRenderer = makeRenderer(cv.far, VW, VH, 1, false);
    const conRenderer = makeRenderer(cv.con, STAGE_W, CONSOLE_H, dpr);

    const scene = new THREE.Scene();
    addLights(scene);
    const farScene = new THREE.Scene();
    addLights(farScene);
    const camera = new THREE.OrthographicCamera(-VW / 2, VW / 2, VH / 2, -VH / 2, -2000, 2000);
    camera.position.z = 500;

    const backdrop = new BackdropView(ctx(cv.bg), ctx(cv.bgn));
    const explosions = new ExplosionsView(scene, (x) => rel(x, this.world.camX), dpr);
    const farBlasts = new ExplosionsView(farScene, (x) => relF(x, this.world.camX), 1, 0.7);
    const playView = new PlayView(scene, this.play, this.shell, this.world);
    const consoleView = new ConsoleView(this.play, playView.ship);
    const hud = new HudView(ctx(cv.hud), this.world, this.play, this.shell, backdrop);
    const overlay = new OverlayView(ctx(cv.ovl), this.shell, this.play, this.settings);

    this.blasts.boomed.connect((b) => (b.plane === 'far' ? farBlasts : explosions).boom(b));
    this.blasts.farCleared.connect(() => farBlasts.clear());
    const applyTheme = (): void => {
      backdrop.apply(this.shell.theme);
      playView.setMenColours(THEMES[this.shell.theme].men);
    };
    this.shell.themeChanged.connect(applyTheme);
    applyTheme();

    this.#updateViews = (realDt, now) => {
      const playing = this.shell.mode === 'play';
      if (playing && !this.#wasPlaying) consoleView.reset();
      this.#wasPlaying = playing;
      consoleView.showScore(playing || this.shell.mode === 'over');
      const dt = realDt * this.world.timeScale;
      playView.update(realDt, now);
      explosions.update(dt);
      farBlasts.update(dt);
      consoleView.update(realDt, this.shell.t);
      overlay.draw();
      this.input.setTapZones(overlay.tapZones());
      hud.draw(realDt);
      backdrop.draw(this.world.camX, this.shell.t, explosions.flashes, farBlasts.flashes, this.world.shake);
      camera.position.x = this.world.shake[0];
      camera.position.y = this.world.shake[1];
    };
    this.#draw = () => {
      farRenderer.render(farScene, camera);
      renderer.render(scene, camera);
      conRenderer.render(consoleView.scene, consoleView.camera);
    };
  }

  /** One frame: actions, rules, then views. */
  step(realDt: number, now: number): void {
    const frame = this.input.poll();
    this.shell.update(realDt, frame);
    this.play.updateField(realDt, this.shell.mode === 'play');
    this.play.score.roll(this.shell.mode === 'play');
    this.world.updateShake(realDt);
    this.#updateViews(realDt, now);
    this.#draw();
    this.#frames++;
  }

  start(): void {
    this.#last = performance.now();
    const loop = (now: number): void => {
      const realDt = Math.min(0.05, this.#clock.tick((now - this.#last) / 1000));
      this.#last = now;
      this.step(realDt, now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /** Test mode only: drops the shield and puts a lander on the ship, so tests can see a ship lost. */
  testRam(): void {
    const ship = this.play.ship, lander = this.play.landers[0];
    if (this.shell.mode !== 'play' || !ship.alive || !lander) return;
    ship.shield = 0;
    ship.flyIn = 0;
    Object.assign(lander, { alive: true, x: ship.x, xd: ship.x, y: ship.y, vx: 0 });
    this.play.checkHits();
  }

  /** Test mode only: drops the shield and launches a missile head-on at the ship from a little way in front, so tests can see a missile hit. */
  testMissile(): void {
    const ship = this.play.ship, m = this.play.missiles.missiles[0];
    if (this.shell.mode !== 'play' || !ship.alive || !m) return;
    ship.shield = 0;
    ship.flyIn = 0;
    Object.assign(m, { alive: true, x: wrapX(ship.x + ship.facing * 80), y: ship.y, vx: -ship.facing * missileSpeed(), vy: 0, life: tuning.missiles.life, burst: 0, owner: null });
  }

  /** Test mode only: puts a lander just above a man on the ground, so tests can see an abduction. The ship is shielded, so nothing ends the test early. */
  testAbduct(): void {
    const man = this.play.men.find((m) => m.state === 'walking'), lander = this.play.landers.find((l) => l.alive && l.mode === 'flying');
    if (this.shell.mode !== 'play' || !man || !lander) return;
    this.play.ship.shield = 999;
    this.play.abductions.ready();
    lander.resumeFlight();
    Object.assign(lander, { x: man.x, xd: man.x, y: man.y + tuning.abduction.grabHeight + 20, vx: 0 });
  }

  /** Test mode only: shoots a lander carrying a man, and puts the falling man in front of the ship, so tests can see a catch. */
  testRescue(): void {
    const lander = this.play.landers.find((l) => l.alive && l.mode === 'rising'), man = lander?.prey;
    if (this.shell.mode !== 'play' || !lander || !man || !this.play.ship.alive) return;
    this.play.kill(lander, 'lander', false);
    man.x = this.play.ship.x;
    man.y = this.play.ship.y - tuning.men.middle;
  }

  /**
   * Test mode only: drops the shield and turns a lander into a mutant a little way ahead of the ship,
   * so tests can see it hunt. Everything else that could reach the ship first is cleared.
   */
  testMutant(): void {
    const play = this.play, ship = play.ship, lander = play.landers.find((l) => l.alive && l.mode === 'flying');
    if (this.shell.mode !== 'play' || !ship.alive || !lander) return;
    for (const l of play.landers) if (l !== lander) l.alive = false;
    for (const e of play.eggs) e.alive = false;
    play.swarm.clear();
    play.missiles.clear();
    ship.shield = 0;
    ship.flyIn = 0;
    // Ahead of the ship and level with it: close in, it lunges straight at the ship.
    Object.assign(lander, { xd: wrapX(ship.x + ship.facing * 200), y: ship.y });
    lander.mutate();
  }

  /** Test mode only: one more ship and smart bomb, as when the biome changes. */
  testExtra(): void {
    this.play.score.gainBiome();
  }

  snapshot(): GameSnapshot {
    const s = this.shell, p = this.play;
    return {
      mode: s.mode,
      menu: s.menu,
      menuItems: s.menuItems(),
      theme: s.theme,
      themeName: THEMES[s.theme].name,
      themeNote: s.themeNote,
      flightModel: this.settings.values.flightModel,
      keyLayout: this.settings.values.keyLayout,
      level: p.score.level,
      score: p.score.score,
      shipX: p.ship.x,
      shipY: p.ship.y,
      cameraX: this.world.camX,
      worldWidth: WORLD,
      landersAlive: p.landers.filter((l) => l.alive).length,
      mutants: p.landers.filter((l) => l.alive && l.mutant).length,
      missilesInFlight: p.missiles.missiles.filter((m) => m.alive).length,
      ships: p.score.ships,
      bombs: p.score.bombs,
      shipAlive: p.ship.alive,
      menDropping: p.men.filter((m) => m.state === 'dropping').length,
      menAlive: p.men.filter((m) => m.alive).length,
      menCarried: p.men.filter((m) => m.state === 'carried').length,
      menCaught: p.men.filter((m) => m.state === 'caught').length,
      frames: this.#frames,
      stageScale: this.stage.scale,
    };
  }
}

/** Local storage, or none where the browser refuses it. */
function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
