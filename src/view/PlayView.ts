/**
 * The 3D view of play: the ship, the landers, eggs, darts and men, the title
 * letters, the laser beams, the dynamite in flight and the white flash of the
 * smart bomb. It reads the rules each frame and places every model relative to
 * the camera, so the world wraps with no join.
 *
 * Each pooled rule object has a matching model, made once, shown or hidden.
 */
import * as THREE from 'three';
import type { Play } from '../game/Play';
import type { Shell } from '../game/Shell';
import { GROUND_Y, rel, VH, VW, type World } from '../game/world';
import { morseOn } from '../game/invaders';
import { tuning } from '../tuning';
import { glowMat } from './materials';
import {
  type DartModel,
  type DynamiteModel,
  type EggModel,
  type LanderModel,
  type ManModel,
  type ShipModel,
  glyphGeometry,
  goldFace,
  goldSide,
  makeDart,
  makeDynamite,
  makeEgg,
  makeLander,
  makeMan,
  makeShip,
} from './models';

interface BeamModel {
  group: THREE.Group;
  core: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  halo: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
}

export class PlayView {
  readonly ship: ShipModel;
  readonly #landers: LanderModel[];
  readonly #eggs: EggModel[];
  readonly #darts: DartModel[];
  readonly #men: ManModel[];
  readonly #title: THREE.Mesh[];
  readonly #beams: BeamModel[];
  readonly #bomb: DynamiteModel;
  readonly #flash: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  #flashT = 0;
  #menColours: readonly [number, number] | null = null;

  constructor(scene: THREE.Scene, private readonly play: Play, private readonly shell: Shell, private readonly world: World) {
    const add = <T extends { root: THREE.Object3D }>(model: T, scale: number): T => {
      model.root.scale.setScalar(scale);
      model.root.visible = false;
      scene.add(model.root);
      return model;
    };
    this.ship = add(makeShip(), tuning.ship.scale);
    this.#landers = play.landers.map(() => add(makeLander(), tuning.landers.scale));
    this.#eggs = play.eggs.map(() => add(makeEgg(), tuning.eggs.scale));
    this.#darts = play.swarm.darts.map(() => add(makeDart(), tuning.darts.scale));
    this.#men = play.men.map(() => add(makeMan(), tuning.men.scale));
    const face = goldFace(), side = goldSide();
    this.#title = shell.title.map((letter) => {
      const m = new THREE.Mesh(glyphGeometry(letter.ch) ?? undefined, [face, side]);
      m.scale.set(150, 180, 100);
      m.visible = false;
      scene.add(m);
      return m;
    });
    const beamGeo = new THREE.PlaneGeometry(1, 1);
    this.#beams = play.laser.beams.map(() => {
      const group = new THREE.Group();
      const core = new THREE.Mesh(beamGeo, glowMat(0xffffff));
      const halo = new THREE.Mesh(beamGeo, glowMat(0xffd24a));
      halo.position.z = -1;
      group.add(halo, core);
      group.visible = false;
      scene.add(group);
      return { group, core, halo };
    });
    this.#bomb = add(makeDynamite(), 26);
    this.#flash = new THREE.Mesh(new THREE.PlaneGeometry(VW, VH), new THREE.MeshBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: 0, depthWrite: false }));
    this.#flash.position.z = 400;
    this.#flash.renderOrder = 30;
    scene.add(this.#flash);
    play.bomb.detonated.connect(() => {
      this.#flashT = tuning.bomb.flash;
    });
  }

  /** Recolours the men for a theme. */
  setMenColours(colours: readonly [number, number]): void {
    if (colours === this.#menColours) return;
    this.#menColours = colours;
    for (const m of this.#men) {
      m.body.color.setHex(colours[0]);
      m.limbs.color.setHex(colours[1]);
    }
  }

  update(realDt: number, now: number): void {
    const { play, shell, world } = this;
    const camX = world.camX;
    const place = (obj: THREE.Object3D, x: number, y: number, z: number): void => {
      obj.position.set(rel(x, camX), y, z);
    };
    const playing = shell.mode === 'play';

    const ship = play.ship, sm = this.ship;
    sm.root.visible = playing;
    place(sm.root, ship.x, ship.y, 50);
    sm.root.rotation.set(0, ship.yaw, 0);
    sm.inner.rotation.set(ship.bank, 0, 0);
    sm.flame.scale.set(ship.flame * (1 + Math.sin(now * 0.03) * 0.08), 1, 1);

    play.landers.forEach((l, i) => {
      const m = this.#landers[i];
      if (!m) return;
      m.root.visible = l.alive;
      if (!l.alive) return;
      place(m.root, l.xd, l.y, 20);
      m.root.rotation.y = l.t * 1.2;
      for (const c of m.claws) c.rotation.z = -0.15 - l.clawOpen * 0.4;
    });
    play.eggs.forEach((e, i) => {
      const m = this.#eggs[i];
      if (!m) return;
      m.root.visible = e.alive;
      if (!e.alive) return;
      place(m.root, e.x, e.y, 15);
      m.root.rotation.y = e.t * 0.4;
      m.seams.material.opacity = 0.25 + (Math.sin(e.t * 2.2) + 1) * 0.2;
      m.light.visible = morseOn(e.t);
    });
    play.swarm.darts.forEach((d, i) => {
      const m = this.#darts[i];
      if (!m) return;
      m.root.visible = d.alive;
      if (!d.alive) return;
      place(m.root, d.x, d.y, 30);
      m.root.rotation.z = Math.atan2(d.vy, d.vx);
      m.jet.scale.set(0.4 + d.push * 1.8 + Math.random() * 0.2, 1, 1);
    });
    play.men.forEach((man, i) => {
      const m = this.#men[i];
      if (!m) return;
      m.root.visible = true;
      place(m.root, man.x, GROUND_Y - 10, 30);
      m.arm.rotation.z = -2.4 + Math.sin(man.phase * 6) * 0.5;
      m.root.rotation.y = Math.sin(man.phase * 0.4) * 0.8;
    });
    shell.title.forEach((letter, i) => {
      const m = this.#title[i];
      if (!m) return;
      m.visible = shell.titleShown;
      place(m, letter.x, 95 + Math.sin(shell.t * 1.2 + letter.x * 0.002) * 10, -100);
      m.rotation.y = Math.sin(shell.t * 0.8 + letter.x * 0.003) * 0.25;
    });

    const laser = tuning.laser;
    play.laser.beams.forEach((b, i) => {
      const m = this.#beams[i];
      if (!m) return;
      m.group.visible = b.life > 0;
      if (b.life <= 0) return;
      const k = Math.max(0, b.life / laser.life), sx = rel(b.x, camX);
      // the full beam for a moment, then it clears from the nose forwards
      const u = Math.max(0, (1 - k - 0.14) / 0.86), back = b.len * Math.min(1, u * u * (3 - 2 * u) * 1.04), vis = Math.max(1, b.len - back);
      m.group.position.set(sx + (b.dir * (back + b.len)) / 2, b.y, 60);
      m.core.scale.set(vis, 4, 1);
      m.halo.scale.set(vis, 2 + 5 * k, 1);
      m.core.material.opacity = k > 1 - (laser.flash / laser.life) * 2 ? 1 : 0;
      m.halo.material.opacity = Math.min(1, k * 1.6);
    });

    const bomb = play.bomb, bm = this.#bomb;
    bm.root.visible = bomb.active;
    if (bomb.active) {
      const e = Math.min(1, bomb.t), ease = 1 - Math.pow(1 - e, 3);
      bm.root.position.set(bomb.sx * (1 - ease), bomb.sy * (1 - ease) + Math.sin(e * Math.PI) * 80, 150);
      bm.root.scale.setScalar(26 + ease * 70);
      bm.root.rotation.set(e * 7, e * 4, e * 9);
      bm.spark.position.copy(bm.curve.getPoint(1 - e * 0.9));
      bm.spark.scale.setScalar(1 + Math.random() * 0.8);
    }

    this.#flashT = Math.max(0, this.#flashT - realDt);
    this.#flash.material.opacity = Math.min(0.7, this.#flashT * 1.6);
  }
}
