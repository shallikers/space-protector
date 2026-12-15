/**
 * The screen demo: the root of the object tree.
 *
 * It owns the settings, the input layer, the ship and camera rules, and the
 * views that draw them. Once a frame it reads the actions, updates the rules,
 * then draws each window in turn: the main view, the radar and the console models.
 *
 *   ScreenDemo
 *   ├── Settings ── changed ──▶ relayout
 *   ├── InputLayer
 *   ├── Ship, CameraRig            (rules)
 *   ├── Stage ── PanelView         (frame and text)
 *   └── WebGL renderer
 *       ├── MainView: sky, stars, mountains, ground, ShipView
 *       ├── RadarView
 *       └── ConsoleModelsView
 */
import * as THREE from 'three';
import { SeededRandom } from '../core/random';
import { CameraRig } from '../game/CameraRig';
import { Settings } from '../game/settings';
import { pilotCommand, Ship } from '../game/Ship';
import { makeRidge, type Ridge } from '../game/terrain';
import { InputLayer } from '../input/InputLayer';
import { tuning } from '../tuning';
import { ConsoleModelsView } from '../view/ConsoleModelsView';
import { GroundView } from '../view/GroundView';
import { MainView } from '../view/MainView';
import { MountainsView } from '../view/MountainsView';
import { RadarView } from '../view/RadarView';
import { ShipView } from '../view/ShipView';
import { SkyView } from '../view/SkyView';
import { StarfieldView } from '../view/StarfieldView';
import { computeLayout, type Rect, type ScreenLayout, STAGE_HEIGHT } from './layout';
import { PanelView } from './PanelView';
import { Stage } from './Stage';

/** What browser tests can read about the demo, without looking at pixels. */
export interface DemoSnapshot {
  topBar: string;
  flightModel: string;
  keyLayout: string;
  paused: boolean;
  shipX: number;
  shipY: number;
  shipFacing: number;
  shipScreenPosition: number;
  cameraX: number;
  worldWidth: number;
  windscreen: Rect;
  radar: Rect;
  viewAspect: number;
}

export class ScreenDemo {
  readonly settings: Settings;
  readonly worldWidth = tuning.world.screens * tuning.world.screenWidth;
  readonly #input: InputLayer;
  readonly #stage: Stage;
  readonly #panel: PanelView;
  readonly #renderer: THREE.WebGLRenderer;
  readonly #ship: Ship;
  readonly #camera: CameraRig;
  readonly #main: MainView;
  readonly #radar: RadarView;
  readonly #consoleModels = new ConsoleModelsView();
  readonly #shipView = new ShipView();
  readonly #starfield: StarfieldView;
  readonly #mountains: MountainsView;
  readonly #ground = new GroundView();
  #layout: ScreenLayout;
  #paused = false;
  #lastTime: number | null = null;

  constructor(parent: HTMLElement, settings: Settings) {
    this.settings = settings;
    this.#input = new InputLayer(settings.values.keyLayout);
    this.#stage = new Stage(parent);
    this.#panel = new PanelView(this.#stage);
    this.#renderer = new THREE.WebGLRenderer({ canvas: this.#stage.canvas, antialias: true, alpha: true });
    this.#renderer.autoClear = false;
    this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // The placeholder planet: one looping ridge per mountain row.
    const random = new SeededRandom(tuning.terrain.seed);
    const ridges: Ridge[] = tuning.terrain.rows.map((row) => makeRidge(random, this.worldWidth, row));
    this.#mountains = new MountainsView(
      tuning.terrain.rows.map((row, i) => ({ ridge: ridges[i] as Ridge, style: row })),
      random,
    );
    this.#starfield = new StarfieldView(this.worldWidth);
    this.#main = new MainView(new SkyView().object, this.#starfield.object, this.#mountains.object, this.#ground.object, this.#shipView.object);
    const nearRow = tuning.terrain.rows[0];
    this.#radar = new RadarView(this.worldWidth, tuning.world.screenWidth, ridges[0] as Ridge, nearRow.depth);

    this.#layout = computeLayout(settings.values.topBar);
    this.#main.setAspect(this.#layout.viewAspect);
    this.#ship = new Ship(tuning.world.screenWidth * 0.4, this.#main.viewHeight * 0.6, this.worldWidth);
    this.#camera = new CameraRig(this.#ship, tuning.world.screenWidth, this.worldWidth);

    settings.changed.connect(this.#applySettings);
    this.#stage.resized.connect(this.#resize);
    this.#applySettings();
    this.#resize();
  }

  start(): void {
    this.#renderer.setAnimationLoop(this.#frame);
  }

  snapshot(): DemoSnapshot {
    const v = this.settings.values;
    return {
      topBar: v.topBar,
      flightModel: v.flightModel,
      keyLayout: v.keyLayout,
      paused: this.#paused,
      shipX: this.#ship.x,
      shipY: this.#ship.y,
      shipFacing: this.#ship.facing,
      shipScreenPosition: this.#camera.shipScreenPosition(this.#ship),
      cameraX: this.#camera.x,
      worldWidth: this.worldWidth,
      windscreen: this.#layout.windscreen,
      radar: this.#layout.radar,
      viewAspect: this.#layout.viewAspect,
    };
  }

  /** Re-lays out the screen when a setting changes. The top bar changes the windscreen's shape. */
  readonly #applySettings = (): void => {
    const v = this.settings.values;
    this.#input.layout = v.keyLayout;
    this.#layout = computeLayout(v.topBar);
    this.#main.setAspect(this.#layout.viewAspect);
    this.#radar.setView(this.#main.viewHeight, (h, d) => this.#main.apparentHeight(h, d));
    this.#consoleModels.setLayout(this.#layout);
    this.#panel.render(this.#layout, v);
  };

  readonly #resize = (): void => {
    const width = this.#stage.element.clientWidth;
    const height = this.#stage.element.clientHeight;
    // The pixel density can change with browser zoom, or on a move to another screen.
    this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.#renderer.setSize(width, height, false);
  };

  readonly #frame = (time: number): void => {
    // Cap the step, so a pause in the browser does not throw the ship across the world.
    const dt = this.#lastTime === null ? 0 : Math.min((time - this.#lastTime) / 1000, 0.05);
    this.#lastTime = time;

    const actions = this.#input.poll();
    if (actions.pressed('switchTopBar')) this.settings.switchTopBar();
    if (actions.pressed('switchFlightModel')) this.settings.switchFlightModel();
    if (actions.pressed('switchKeyLayout')) this.settings.switchKeyLayout();
    if (actions.pressed('toggleHelp')) this.#panel.helpVisible = !this.#panel.helpVisible;
    if (actions.pressed('pause')) {
      this.#paused = !this.#paused;
      this.#panel.paused = this.#paused;
    }

    const step = this.#paused ? 0 : dt;
    const flightModel = this.settings.values.flightModel;
    const bounds = {
      minY: tuning.terrain.groundHeight + tuning.ship.minHeight,
      maxY: this.#main.viewHeight - tuning.ship.topGap,
    };
    if (step > 0) {
      this.#ship.update(step, pilotCommand(actions), flightModel, bounds);
      this.#camera.update(step, this.#ship, flightModel);
    }

    this.#main.follow(this.#camera.x);
    this.#starfield.follow(this.#camera.x);
    this.#mountains.follow(this.#camera.x);
    this.#ground.follow(this.#camera.x);
    this.#shipView.sync(this.#ship, this.#camera.x, this.worldWidth, step);
    this.#radar.sync(this.#ship, this.#camera.x);
    this.#consoleModels.update(step);
    this.#render();
  };

  #render(): void {
    const renderer = this.#renderer;
    const scale = this.#stage.element.clientWidth / 1280;
    renderer.setScissorTest(false);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();

    renderer.setScissorTest(true);
    this.#renderInto(this.#layout.windscreen, scale, this.#main.scene, this.#main.camera, 0x000000);
    this.#renderInto(this.#layout.radar, scale, this.#radar.scene, this.#radar.camera, tuning.colours.radarBackground);

    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, this.#stage.element.clientWidth, this.#stage.element.clientHeight);
    renderer.clearDepth();
    renderer.render(this.#consoleModels.scene, this.#consoleModels.camera);
  }

  /** Draws one scene into one window of the stage. WebGL counts up from the bottom, so y is flipped. */
  #renderInto(rect: Rect, scale: number, scene: THREE.Scene, camera: THREE.Camera, clearColour: number): void {
    const x = rect.x * scale;
    const y = (STAGE_HEIGHT - rect.y - rect.h) * scale;
    this.#renderer.setViewport(x, y, rect.w * scale, rect.h * scale);
    this.#renderer.setScissor(x, y, rect.w * scale, rect.h * scale);
    this.#renderer.setClearColor(clearColour, 1);
    this.#renderer.clear();
    this.#renderer.render(scene, camera);
  }
}
