/**
 * The console's 3D models: the ships left, which copy every move of the ship
 * in play, and the sticks of dynamite, whose fuses burn down when a smart bomb
 * is used.
 *
 * Each row holds up to six, in two rows of three on its plate. A lost ship
 * breaks apart. A won ship or stick of dynamite flies into place.
 */
import * as THREE from 'three';
import type { Play } from '../game/Play';
import { CONSOLE_H, CONSOLE_Y, PLATE_W, RAD_H, RAD_X, RAD_W, RAD_Y, STAGE_W } from '../hud/layout';
import { tuning } from '../tuning';
import { addLights } from './materials';
import { type DynamiteModel, makeDynamite, makeShip, type ShipModel } from './models';
import { Wreck } from './Wreck';

const SHIP_SCALE = 9;
const SHIP_SCALE_SMALL = 7.5;
const BOMB_SCALE = 21;
const BOMB_SCALE_SMALL = 14;


/** The middle of each plate, in the console scene's units (y counts down from the console's top). */
const SHIP_PLATE_X = 24 + PLATE_W / 2;
const BOMB_PLATE_X = RAD_X + RAD_W + 22 + PLATE_W / 2;
const PLATE_MID_Y = -(RAD_Y + RAD_H / 2 - CONSOLE_Y);

/** Where item i of n sits on a plate: one row for three or fewer, else two rows of three. */
export function slot(i: number, n: number, plateX: number, gap: number): { x: number; y: number } {
  const rows = n > 3 ? 2 : 1;
  const row = Math.floor(i / 3), col = i % 3;
  const inRow = rows === 1 ? n : row === 0 ? 3 : n - 3;
  const x = plateX + (col - (inRow - 1) / 2) * gap;
  const y = rows === 1 ? PLATE_MID_Y : PLATE_MID_Y + (row === 0 ? 19 : -19);
  return { x, y };
}

interface Flyer {
  /** How far through flying into place it is, from 0 to 1. 1 means in place. */
  fly: number;
}

export class ConsoleView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(0, STAGE_W, 0, -CONSOLE_H, -500, 500);
  readonly #ships: Array<{ model: ShipModel } & Flyer>;
  readonly #bombs: Array<{ model: DynamiteModel; burn: number } & Flyer>;
  readonly #wreck: Wreck;
  #shipsShown: number = tuning.game.ships;
  #bombsShown: number = tuning.smartBombs;
  /** In play and at GAME OVER the rows show the player's ships and bombs. Elsewhere, a full starting set. */
  #showScore = false;

  constructor(private readonly play: Play, private readonly mainShip: ShipModel) {
    addLights(this.scene);
    this.camera.position.z = 200;
    this.#ships = Array.from({ length: tuning.game.maxShips }, () => {
      const model = makeShip();
      model.root.scale.setScalar(SHIP_SCALE);
      this.scene.add(model.root);
      return { model, fly: 1 };
    });
    this.#bombs = Array.from({ length: tuning.game.maxBombs }, () => {
      const model = makeDynamite();
      model.root.scale.setScalar(BOMB_SCALE);
      model.root.rotation.z = -0.35;
      this.scene.add(model.root);
      return { model, burn: -1, fly: 1 };
    });
    const first = this.#ships[0];
    if (!first) throw new Error('The console has no ships');
    this.#wreck = new Wreck(first.model, tuning.danger.consoleWreckLife, tuning.danger.consoleWreckSpeed);
    this.scene.add(this.#wreck.root);
    this.#snap();
    play.bomb.used.connect((index) => {
      const b = this.#bombs[index];
      if (b) b.burn = 0;
    });
    play.shipLost.connect(() => {
      // The last ship in the row breaks apart.
      const n = play.score.ships, lost = this.#ships[n];
      if (!lost) return;
      const at = slot(n, n + 1, SHIP_PLATE_X, 56);
      this.#wreck.root.position.set(at.x, at.y, 0);
      this.#wreck.root.scale.setScalar(lost.model.root.scale.x);
      this.#wreck.start(this.mainShip.root.rotation.y, this.mainShip.inner.rotation.x);
      this.#shipsShown = n;
    });
  }

  /** What the rows show now. */
  #counts(): { ships: number; bombs: number } {
    return this.#showScore ? this.play.score : { ships: tuning.game.ships, bombs: tuning.smartBombs };
  }

  /** Switches between the player's ships and bombs and the starting set, snapping into place. */
  showScore(show: boolean): void {
    if (show === this.#showScore) return;
    this.#showScore = show;
    this.reset();
  }

  /** A new game: the starting ships and every stick of dynamite back, unlit, with nothing flying in. */
  reset(): void {
    for (const b of this.#bombs) {
      b.burn = -1;
      b.fly = 1;
    }
    for (const s of this.#ships) s.fly = 1;
    const counts = this.#counts();
    this.#shipsShown = counts.ships;
    this.#bombsShown = counts.bombs;
    this.#snap();
  }

  /** Puts every ship and bomb straight into its place. */
  #snap(): void {
    const { ships, bombs } = this.#counts();
    this.#ships.forEach((s, i) => {
      const at = slot(i, ships, SHIP_PLATE_X, 56);
      s.model.root.position.set(at.x, at.y, 0);
      s.model.root.scale.setScalar(ships > 3 ? SHIP_SCALE_SMALL : SHIP_SCALE);
    });
    this.#bombs.forEach((b, i) => {
      const at = slot(i, bombs, BOMB_PLATE_X - 6, bombs > 3 ? 48 : 54);
      b.model.root.position.set(at.x, at.y - 7, 0);
      b.model.root.scale.setScalar(bombs > 3 ? BOMB_SCALE_SMALL : BOMB_SCALE);
    });
  }

  update(realDt: number, t: number): void {
    const score = this.#counts(), main = this.mainShip;
    // A ship or bomb won flies in. Ships come from the left edge, bombs from the right.
    for (; this.#shipsShown < score.ships; this.#shipsShown++) {
      const s = this.#ships[this.#shipsShown];
      if (s) s.fly = 0;
    }
    this.#shipsShown = Math.min(this.#shipsShown, score.ships);
    for (; this.#bombsShown < score.bombs; this.#bombsShown++) {
      const b = this.#bombs[this.#bombsShown];
      if (b) {
        b.fly = 0;
        b.burn = -1;
      }
    }
    this.#bombsShown = Math.min(this.#bombsShown, score.bombs);

    const nShips = score.ships, shipScale = nShips > 3 ? SHIP_SCALE_SMALL : SHIP_SCALE;
    this.#ships.forEach((s, i) => {
      const { root, inner, flame } = s.model;
      root.visible = i < nShips;
      if (!root.visible) return;
      const at = slot(i, nShips, SHIP_PLATE_X, 56);
      s.fly = Math.min(1, s.fly + realDt / tuning.danger.consoleFlyTime);
      const e = 1 - Math.pow(1 - s.fly, 3);
      // Glide to its place, so the row closes up or splits into two smoothly.
      const x = -40 + (at.x + 40) * e;
      root.position.x += (x - root.position.x) * (s.fly < 1 ? 1 : Math.min(1, realDt * 8));
      root.position.y += (at.y - root.position.y) * Math.min(1, realDt * 8);
      root.scale.setScalar(root.scale.x + (shipScale - root.scale.x) * Math.min(1, realDt * 8));
      root.rotation.y = s.fly < 1 ? 0 : main.root.rotation.y;
      inner.rotation.x = s.fly < 1 ? 0 : main.inner.rotation.x;
      flame.scale.x = s.fly < 1 ? 1.6 : main.flame.scale.x;
    });
    this.#wreck.update(realDt);

    const nBombs = Math.max(score.bombs, this.#burning()), bombScale = nBombs > 3 ? BOMB_SCALE_SMALL : BOMB_SCALE;
    this.#bombs.forEach((b, i) => {
      const { root, spark, curve } = b.model;
      const at = slot(i, nBombs, BOMB_PLATE_X - 6, nBombs > 3 ? 48 : 54);
      b.fly = Math.min(1, b.fly + realDt / tuning.danger.consoleFlyTime);
      const e = 1 - Math.pow(1 - b.fly, 3);
      const x = STAGE_W + 40 + (at.x - STAGE_W - 40) * e;
      root.position.x += (x - root.position.x) * (b.fly < 1 ? 1 : Math.min(1, realDt * 8));
      root.position.y += (at.y - 7 - root.position.y) * Math.min(1, realDt * 8);
      let size = bombScale;
      if (b.burn >= 0) {
        b.burn += realDt / 0.45;
        spark.position.copy(curve.getPoint(Math.max(0, 1 - b.burn)));
        size = bombScale * Math.max(0, 1 - Math.max(0, b.burn - 0.8) * 5);
        root.visible = b.burn <= 1;
      } else {
        root.visible = i < score.bombs;
        spark.position.copy(curve.getPoint(1));
      }
      root.scale.setScalar(root.scale.x + (size - root.scale.x) * Math.min(1, realDt * 10));
      if (b.burn > 0.8) root.scale.setScalar(size);
      spark.scale.setScalar(0.8 + Math.random() * 0.9);
      root.rotation.y = Math.sin(t * 0.8 + i) * 0.5 + (1 - e) * 6;
    });
  }

  /** How many bombs are still burning down, so the row keeps its shape until they are gone. */
  #burning(): number {
    let last = 0;
    this.#bombs.forEach((b, i) => {
      if (b.burn >= 0 && b.burn <= 1) last = i + 1;
    });
    return last;
  }
}
