/**
 * The console's 3D models: the spare ships, which copy every move of the ship
 * in play, and the sticks of dynamite, whose fuses burn down when a smart bomb
 * is used.
 */
import * as THREE from 'three';
import type { Play } from '../game/Play';
import { CONSOLE_H, CONSOLE_Y, PLATE_W, RAD_H, RAD_W, RAD_X, RAD_Y, STAGE_W } from '../hud/layout';
import { tuning } from '../tuning';
import { addLights } from './materials';
import { type DynamiteModel, makeDynamite, makeShip, type ShipModel } from './models';

const BOMB_SCALE = 21;

export class ConsoleView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(0, STAGE_W, 0, -CONSOLE_H, -500, 500);
  readonly #ships: ShipModel[];
  readonly #bombs: Array<{ model: DynamiteModel; burn: number }>;

  constructor(private readonly play: Play, private readonly mainShip: ShipModel) {
    addLights(this.scene);
    this.camera.position.z = 200;
    this.#ships = Array.from({ length: tuning.game.ships }, (_, i) => {
      const s = makeShip();
      s.root.scale.setScalar(9);
      s.root.position.set(24 + 42 + i * 56, -(RAD_Y - CONSOLE_Y + 46), 0);
      this.scene.add(s.root);
      return s;
    });
    const bx0 = RAD_X + RAD_W + 22 + PLATE_W / 2 - 6, by0 = -(RAD_Y + RAD_H / 2 - CONSOLE_Y) - 7;
    this.#bombs = Array.from({ length: tuning.smartBombs }, (_, i) => {
      const model = makeDynamite();
      model.root.scale.setScalar(BOMB_SCALE);
      model.root.position.set(bx0 + (i - 1) * 54, by0, 0);
      model.root.rotation.z = -0.35;
      this.scene.add(model.root);
      return { model, burn: -1 };
    });
    play.bomb.used.connect((index) => {
      const b = this.#bombs[index];
      if (b) b.burn = 0;
    });
  }

  /** A new game: every stick of dynamite back, unlit. */
  reset(): void {
    for (const b of this.#bombs) {
      b.burn = -1;
      b.model.root.visible = true;
    }
  }

  update(realDt: number, t: number): void {
    const score = this.play.score, main = this.mainShip;
    this.#ships.forEach((s, i) => {
      s.root.visible = i < score.ships;
      s.root.rotation.y = main.root.rotation.y;
      s.inner.rotation.x = main.inner.rotation.x;
      s.flame.scale.x = main.flame.scale.x;
    });
    this.#bombs.forEach((b, i) => {
      const { root, spark, curve } = b.model;
      if (b.burn >= 0) {
        b.burn += realDt / 0.45;
        spark.position.copy(curve.getPoint(Math.max(0, 1 - b.burn)));
        root.scale.setScalar(BOMB_SCALE * Math.max(0, 1 - Math.max(0, b.burn - 0.8) * 5));
        if (b.burn > 1) root.visible = false;
      } else {
        root.visible = i < score.bombs;
        root.scale.setScalar(BOMB_SCALE);
        spark.position.copy(curve.getPoint(1));
      }
      spark.scale.setScalar(0.8 + Math.random() * 0.9);
      root.rotation.y = Math.sin(t * 0.8 + i) * 0.5;
    });
  }
}
