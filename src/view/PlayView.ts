/**
 * The 3D view of play: the ship, the landers and their beams, eggs, darts and
 * men, the cable the rescued men hang from, the title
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
import { DEPTH } from './depth';
import { Wreck } from './Wreck';
import {
  type DartModel,
  type DynamiteModel,
  type EggModel,
  type LanderModel,
  type ManModel,
  type MissileModel,
  type ShipModel,
  glyphGeometry,
  goldFace,
  goldSide,
  makeDart,
  makeDynamite,
  makeEgg,
  makeLander,
  makeMan,
  makeMissile,
  makeShip,
  CHUTE_HEIGHT,
  LANDER_COLOURS,
  MUTANT_COLOURS,
} from './models';
import type { Man } from '../game/men';

/** How high a man's hands are above his feet, in model units, with his arms up. */
const HANDS_UP = 1.42;

/** A man's limbs and body, for a pose. */
interface Pose {
  armL: number;
  armR: number;
  legL: number;
  legR: number;
  squash: number;
  sway: number;
}

/** The pose being worked out, reused so posing a man creates nothing. */
const pose: Pose = { armL: 0, armR: 0, legL: 0, legR: 0, squash: 1, sway: 0 };

/**
 * How a man reacts when a lander comes for him: he points at it, fires his
 * little gun, then cowers. Each has three versions, picked when it comes.
 */
function reaction(man: Man, p: number): Pose {
  const m = tuning.men, t = man.t;
  pose.armL = -0.12;
  pose.armR = 0.12;
  pose.legL = 0;
  pose.legR = 0;
  pose.squash = 1;
  pose.sway = 0;
  if (t < m.pointTime) {
    const v = man.reactions[0];
    if (v === 0) {
      pose.armR = 2.4; // one arm, pointing up
    } else if (v === 1) {
      pose.armL = -2.3; // both arms, pointing up
      pose.armR = 2.3;
    } else {
      pose.armR = 2.2 + Math.sin(p * 14) * 0.25; // jumping up and down, jabbing a finger
      pose.squash = 1 + Math.max(0, Math.sin(p * 12)) * 0.08;
    }
  } else if (t < m.pointTime + m.gunTime) {
    // The little gun: a sharp kick back on each shot, which does no harm.
    const v = man.reactions[1], rate = v === 1 ? 12 : v === 2 ? 4 : 7, kick = Math.pow(Math.max(0, Math.sin(p * rate)), 6) * 0.35;
    if (v === 0) {
      pose.armR = 2.0 - kick; // one-handed
    } else if (v === 1) {
      pose.armL = -1.7 + kick; // two-handed, rapid
      pose.armR = 1.7 - kick;
    } else {
      pose.armR = 2.5 - kick * 1.5; // feet planted, slow and steady
      pose.legL = -0.25;
      pose.legR = 0.25;
    }
  } else {
    const v = man.reactions[2];
    if (v === 0) {
      pose.armL = -2.6; // crouched, arms over his head
      pose.armR = 2.6;
      pose.squash = 0.72;
    } else if (v === 1) {
      pose.armL = -0.6; // curled up, shaking
      pose.armR = 0.6;
      pose.squash = 0.62;
      pose.legL = -0.5;
      pose.legR = 0.5;
      pose.sway = Math.sin(p * 30) * 0.04;
    } else {
      pose.armL = -2.9; // arms up, begging, swaying
      pose.armR = 2.9;
      pose.sway = Math.sin(p * 4) * 0.2;
    }
  }
  return pose;
}

/** The letters of GAME OVER, with a gap between the words. */
const GAME_OVER = 'GAME OVER';
const OVER_SPACING = 106;
const OVER_Y = 40;

interface OverLetter {
  mesh: THREE.Mesh;
  /** Where it sits once built, across the view. */
  x: number;
  /** Where it flies in from, and its tumble on the way. */
  from: THREE.Vector3;
  spin: THREE.Vector3;
}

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
  readonly #missiles: MissileModel[];
  /** Each lander's beam of light, shining down while it abducts. */
  readonly #beamsDown: Array<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>;
  /** The short cables under the ship, one for each man hanging on. */
  readonly #cables: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  readonly #title: THREE.Mesh[];
  readonly #beams: BeamModel[];
  readonly #bomb: DynamiteModel;
  readonly #flash: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  #flashT = 0;
  readonly #wreck: Wreck;
  readonly #wreckAt = { x: 0, y: 0 };
  readonly #shield: THREE.Group;
  readonly #shieldFill: THREE.MeshBasicMaterial;
  readonly #shieldEdge: THREE.MeshBasicMaterial;
  readonly #over: OverLetter[];
  /** Each man's turn towards the way he faces, eased so he never snaps round. */
  readonly #manTurn: number[] = [];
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
    this.#missiles = play.missiles.missiles.map(() => add(makeMissile(), tuning.missiles.scale));
    // The beam: a flat glowing wedge, narrow at the lander and wide at the bottom, just behind the lander.
    const wedge = new THREE.BufferGeometry();
    // Bright at the top, fading towards the bottom. Wound to face the camera.
    wedge.setAttribute('position', new THREE.Float32BufferAttribute([-0.25, 0, 0, 0.6, -1, 0, 0.25, 0, 0, -0.25, 0, 0, -0.6, -1, 0, 0.6, -1, 0], 3));
    wedge.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 0.15, 0.15, 0.15, 1, 1, 1, 1, 1, 1, 0.15, 0.15, 0.15, 0.15, 0.15, 0.15], 3));
    this.#beamsDown = play.landers.map(() => {
      const m = glowMat(0x9dffb0);
      m.vertexColors = true;
      const mesh = new THREE.Mesh(wedge, m);
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    });
    const cableGeo = new THREE.BufferGeometry();
    cableGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Array(play.men.length * 6).fill(0), 3));
    this.#cables = new THREE.LineSegments(cableGeo, new THREE.LineBasicMaterial({ color: 0xd6dbe6 }));
    this.#cables.frustumCulled = false;
    scene.add(this.#cables);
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
    this.#flash.position.z = DEPTH.flash;
    this.#flash.renderOrder = 30;
    scene.add(this.#flash);
    play.bomb.detonated.connect(() => {
      this.#flashT = tuning.bomb.flash;
    });

    // The wreck: the ship's own parts, flying apart when it is lost.
    this.#wreck = new Wreck(this.ship, tuning.danger.wreckLife, tuning.danger.wreckSpeed);
    this.#wreck.root.scale.setScalar(tuning.ship.scale);
    scene.add(this.#wreck.root);
    play.shipLost.connect(({ x, y }) => {
      this.#wreckAt.x = x;
      this.#wreckAt.y = y;
      this.#wreck.start(play.ship.yaw, play.ship.bank);
    });

    // The shield: a low-poly bubble round the ship that glows, then fades and flickers out.
    this.#shieldFill = glowMat(0x5fe8ff);
    this.#shieldEdge = new THREE.MeshBasicMaterial({ color: 0xbff6ff, wireframe: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const bubble = new THREE.IcosahedronGeometry(1, 1);
    this.#shield = new THREE.Group();
    this.#shield.add(new THREE.Mesh(bubble, this.#shieldFill), new THREE.Mesh(bubble, this.#shieldEdge));
    this.#shield.scale.set(2.3, 1.3, 1.3);
    this.#shield.position.x = 0.3;
    this.ship.root.add(this.#shield);

    // GAME OVER: each letter flies in from somewhere off to the side, tumbling, and settles into place.
    const letters = [...GAME_OVER];
    this.#over = letters.flatMap((ch, i) => {
      if (ch === ' ') return [];
      const mesh = new THREE.Mesh(glyphGeometry(ch) ?? undefined, [face, side]);
      mesh.scale.set(88, 106, 70);
      mesh.visible = false;
      scene.add(mesh);
      const side1 = Math.random() < 0.5 ? -1 : 1;
      return [{
        mesh,
        x: (i - (letters.length - 1) / 2) * OVER_SPACING,
        from: new THREE.Vector3(side1 * (VW * 0.4 + Math.random() * VW * 0.3), (Math.random() - 0.5) * VH * 1.4, 200 + Math.random() * 300),
        spin: new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 8),
      }];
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
    sm.root.visible = playing && ship.alive;
    this.#updateShield(ship.shield, now);
    if (shell.mode === 'home' || shell.mode === 'splash') this.#wreck.stop();
    this.#wreck.update(realDt * world.timeScale);
    if (this.#wreck.active) this.#wreck.root.position.set(rel(this.#wreckAt.x, camX), this.#wreckAt.y, DEPTH.ship);
    this.#updateGameOver();
    place(sm.root, ship.x, ship.y, DEPTH.ship);
    sm.root.rotation.set(0, ship.yaw, 0);
    sm.inner.rotation.set(ship.bank, 0, 0);
    sm.flame.scale.set(ship.flame * (1 + Math.sin(now * 0.03) * 0.08), 1, 1);

    play.landers.forEach((l, i) => {
      const m = this.#landers[i];
      if (!m) return;
      m.root.visible = l.alive;
      if (!l.alive) return;
      place(m.root, l.xd, l.y, DEPTH.lander(i));
      const colours = l.mutant ? MUTANT_COLOURS : LANDER_COLOURS;
      m.bright.color.setHex(colours.bright);
      m.dark.color.setHex(colours.dark);
      if (l.mutant) {
        // A mutant spins faster, its dome flashes red, and its legs swing about.
        const mu = tuning.mutants;
        m.root.rotation.y = l.t * mu.spin;
        m.dome.emissive.setHex(Math.sin(l.t * mu.flashRate) > 0 ? 0xff2a4a : 0x330010);
        for (let k = 0; k < m.claws.length; k++) {
          const c = m.claws[k];
          if (c) c.rotation.z = -0.35 + Math.sin(l.t * mu.legRate + k * 2.1) * mu.legSwing;
        }
        return;
      }
      m.dome.emissive.setHex(0x333333);
      m.root.rotation.y = l.t * 1.2;
      // Abducting, the legs reach down and close round the man.
      const open = l.mode === 'flying' ? l.clawOpen : l.mode === 'descending' ? 1 : 0;
      for (const c of m.claws) c.rotation.z = -0.15 - open * 0.4;
    });
    play.landers.forEach((l, i) => {
      const b = this.#beamsDown[i];
      if (!b) return;
      const on = l.alive && l.mode !== 'flying';
      b.visible = on;
      if (!on) return;
      // Down to the ground while it descends, and round the man while it carries him.
      const bottom = l.mode === 'descending' ? GROUND_Y : (l.prey?.y ?? GROUND_Y) - 6;
      place(b, l.xd, l.y - 8, DEPTH.lander(i) - DEPTH.beamBehind);
      b.scale.set(tuning.landers.scale * 2.2, Math.max(1, l.y - 8 - bottom), 1);
      b.material.opacity = 0.32 + Math.sin(l.t * 9) * 0.06;
    });
    play.eggs.forEach((e, i) => {
      const m = this.#eggs[i];
      if (!m) return;
      m.root.visible = e.alive;
      if (!e.alive) return;
      place(m.root, e.x, e.y, DEPTH.egg(i));
      // Spinning about its long axis, which lies across the screen.
      m.root.rotation.x = e.t * tuning.eggs.spin;
      m.seams.material.opacity = 0.25 + (Math.sin(e.t * 2.2) + 1) * 0.3;
      m.light.visible = morseOn(e.t);
    });
    play.swarm.darts.forEach((d, i) => {
      const m = this.#darts[i];
      if (!m) return;
      m.root.visible = d.alive;
      if (!d.alive) return;
      place(m.root, d.x, d.y, DEPTH.dart(i));
      m.root.rotation.z = Math.atan2(d.vy, d.vx);
      m.jet.scale.set(0.4 + d.push * 1.8 + Math.random() * 0.2, 1, 1);
    });
    play.missiles.missiles.forEach((ms, i) => {
      const m = this.#missiles[i];
      if (!m) return;
      m.root.visible = ms.alive;
      if (!ms.alive) return;
      place(m.root, ms.x, ms.y, DEPTH.missile(i));
      m.root.rotation.z = Math.atan2(ms.vy, ms.vx);
      m.jet.scale.set(1, 0.6 + ms.burst * 1.8 + Math.random() * 0.25, 1);
    });
    const cable = this.#cables.geometry.getAttribute('position') as THREE.BufferAttribute;
    let cables = 0;
    play.men.forEach((man, i) => {
      const m = this.#men[i];
      if (!m) return;
      m.root.visible = man.alive;
      if (!man.alive) return;
      place(m.root, man.x, man.y - 10, DEPTH.man(i));
      this.#poseMan(man, m, i, realDt);
      if (man.state === 'caught' && ship.alive) {
        // A short cable from the ship's underside down to his hands.
        const top = m.root.position.x;
        cable.setXYZ(cables * 2, top, ship.y - 8, DEPTH.man(i));
        cable.setXYZ(cables * 2 + 1, top, man.y - 10 + HANDS_UP * tuning.men.scale, DEPTH.man(i));
        cables++;
      }
    });
    this.#cables.geometry.setDrawRange(0, cables * 2);
    cable.needsUpdate = true;
    shell.title.forEach((letter, i) => {
      const m = this.#title[i];
      if (!m) return;
      m.visible = shell.titleShown;
      place(m, letter.x, 95 + Math.sin(shell.t * 1.2 + letter.x * 0.002) * 10, DEPTH.title);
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
      m.group.position.set(sx + (b.dir * (back + b.len)) / 2, b.y, DEPTH.beam);
      m.core.scale.set(vis, 4, 1);
      m.halo.scale.set(vis, 2 + 5 * k, 1);
      m.core.material.opacity = k > 1 - (laser.flash / laser.life) * 2 ? 1 : 0;
      m.halo.material.opacity = Math.min(1, k * 1.6);
    });

    const bomb = play.bomb, bm = this.#bomb;
    bm.root.visible = bomb.active;
    if (bomb.active) {
      const e = Math.min(1, bomb.t), ease = 1 - Math.pow(1 - e, 3);
      bm.root.position.set(bomb.sx * (1 - ease), bomb.sy * (1 - ease) + Math.sin(e * Math.PI) * 80, DEPTH.dynamite);
      bm.root.scale.setScalar(26 + ease * 70);
      bm.root.rotation.set(e * 7, e * 4, e * 9);
      bm.spark.position.copy(bm.curve.getPoint(1 - e * 0.9));
      bm.spark.scale.setScalar(1 + Math.random() * 0.8);
    }

    this.#flashT = Math.max(0, this.#flashT - realDt);
    this.#flash.material.opacity = Math.min(0.7, this.#flashT * 1.6);
  }

  /**
   * A man's pose. Falling, arms and legs spread. Under the parachute, arms up
   * holding the lines and legs dangling. Landing, knees bent while the
   * parachute crumples and fades. On the ground, walking or waving.
   */
  #poseMan(man: Man, m: ManModel, i: number, realDt: number): void {
    const t = tuning.men, p = man.phase;
    let armL = -0.12, armR = 0.12, legL = 0, legR = 0, swing = 0, squash = 1, sway = 0, face = man.facing * 0.9;
    if (man.state === 'dropping') {
      face = 0;
      if (man.chute <= 0) {
        // Free fall: spread out, wobbling.
        armL = -1.3 + Math.sin(p * 9) * 0.15;
        armR = 1.3 - Math.sin(p * 9) * 0.15;
        legL = -0.35;
        legR = 0.35;
        sway = Math.sin(p * 5) * 0.12;
      } else {
        // Holding the lines, legs dangling, swinging under the canopy.
        armL = -2.85;
        armR = 2.85;
        legL = Math.sin(p * 3.1) * 0.12;
        legR = -Math.sin(p * 2.7) * 0.12;
        swing = Math.sin(p * 3) * 0.25;
        sway = Math.sin(p * 1.8) * 0.18 * man.chute;
      }
    } else if (man.state === 'targeted') {
      face = 0;
      ({ armL, armR, legL, legR, squash, sway } = reaction(man, p));
    } else if (man.state === 'beamed') {
      // Frozen in the beam, arms out.
      face = 0;
      armL = -1.5;
      armR = 1.5;
      sway = Math.sin(p * 20) * 0.03;
    } else if (man.state === 'carried') {
      // Kicking his legs and reaching down.
      face = 0;
      armL = -0.35 + Math.sin(p * 6) * 0.15;
      armR = 0.35 - Math.sin(p * 6.5) * 0.15;
      swing = Math.sin(p * 14) * 0.7;
    } else if (man.state === 'falling') {
      // Flailing and tumbling slowly.
      face = 0;
      armL = -1.6 + Math.sin(p * 11) * 0.7;
      armR = 1.6 + Math.sin(p * 12) * 0.7;
      legL = -0.3 + Math.sin(p * 9) * 0.4;
      legR = 0.3 - Math.sin(p * 10) * 0.4;
      sway = Math.sin(man.t * 1.7) * 0.35;
    } else if (man.state === 'caught') {
      // Holding the cable, legs swinging with the ship.
      face = 0;
      armL = -2.95;
      armR = 2.95;
      legL = Math.sin(p * 3) * 0.1;
      legR = -Math.sin(p * 3.4) * 0.1;
      sway = man.swing;
    } else if (man.state === 'landing') {
      face = 0;
      const bend = 1 - Math.min(1, man.t / t.landTime);
      squash = 1 - 0.28 * bend;
      legL = -0.35 * bend;
      legR = 0.35 * bend;
      armL = -0.12 - 0.6 * bend;
      armR = 0.12 + 0.6 * bend;
    } else if (man.celebrate > 0) {
      // Set down: both arms up, celebrating.
      face = 0;
      armL = -2.7 - Math.sin(p * 10) * 0.3;
      armR = 2.7 + Math.sin(p * 10) * 0.3;
      squash = 1 + Math.max(0, Math.sin(p * 10)) * 0.06;
    } else if (man.wave > 0) {
      face = 0;
      armR = 2.6 + Math.sin(p * 9) * 0.45;
    } else {
      // Walking: legs and arms swing forwards and back.
      swing = Math.sin(p * 7);
    }
    const striding = man.state === 'walking' && man.wave <= 0 && man.celebrate <= 0;
    m.armL.rotation.set(striding ? -swing * 0.45 : 0, 0, armL);
    m.armR.rotation.set(striding ? swing * 0.45 : 0, 0, armR);
    m.legL.rotation.set(striding ? swing * 0.5 : swing, 0, legL);
    m.legR.rotation.set(striding ? -swing * 0.5 : -swing, 0, legR);
    m.figure.scale.y = squash;
    m.hang.rotation.z = sway;
    // Turn smoothly towards the way he faces: three-quarters on when walking, to the front otherwise.
    const turn = this.#manTurn[i] ?? 0;
    this.#manTurn[i] = turn + (face - turn) * Math.min(1, realDt * 6);
    m.root.rotation.y = this.#manTurn[i] ?? 0;
    // Falling, he turns slowly over as he goes.
    if (man.state === 'falling') m.root.rotation.y = man.t * 2.4;

    // The parachute: packed in free fall, popping open, then crumpling and fading after landing.
    const crumple = man.state === 'dropping' ? 0 : Math.min(1, man.landed / t.crumpleTime);
    m.chute.visible = man.chute > 0 && crumple < 1;
    if (!m.chute.visible) return;
    const open = man.chute, pop = open < 1 ? open * (1.15 - 0.15 * open) : 1;
    m.chute.scale.set(pop * (1 + crumple * 0.3), Math.max(0.08, pop * (1 - crumple * 0.9)), pop * (1 + crumple * 0.3));
    m.chute.position.set(crumple * 0.9, -crumple * (CHUTE_HEIGHT - 0.25), 0);
    m.chute.rotation.z = -crumple * 1.1;
    for (const mt of m.chuteMats) mt.opacity = (mt instanceof THREE.LineBasicMaterial ? 0.8 : 1) * (1 - crumple);
  }

  /** Full while the ship flies in, then fading over the shield's last seconds, flickering as it goes. */
  #updateShield(shield: number, now: number): void {
    const fade = Math.min(1, shield / tuning.danger.shieldTime);
    this.#shield.visible = fade > 0;
    if (fade <= 0) return;
    const flicker = fade < 0.4 && Math.sin(now * 0.045) < 0 ? 0.35 : 1;
    this.#shieldFill.opacity = tuning.danger.shieldFill * fade * flicker;
    this.#shieldEdge.opacity = tuning.danger.shieldEdge * fade * flicker;
    // It turns only about the ship's nose-to-tail line, so the stretched bubble always covers the ship.
    this.#shield.rotation.set((now / 1000) * tuning.danger.shieldSpin, 0, 0);
  }

  /** The GAME OVER letters build themselves, one after another, then bob gently. */
  #updateGameOver(): void {
    const shell = this.shell, show = shell.mode === 'over';
    this.#over.forEach((l, i) => {
      l.mesh.visible = show;
      if (!show) return;
      const d = tuning.danger;
      const u = Math.max(0, Math.min(1, (shell.t - d.overStart - i * d.overStagger) / d.overFlight));
      // An ease that overshoots a little, then settles.
      const e = u === 0 ? 0 : 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
      const bob = Math.sin(shell.t * 1.4 + i * 0.6) * 6 * u;
      l.mesh.position.set(l.from.x + (l.x - l.from.x) * e, l.from.y + (OVER_Y - l.from.y) * e + bob, l.from.z + (DEPTH.gameOver - l.from.z) * e);
      const k = 1 - Math.min(1, e);
      l.mesh.rotation.set(l.spin.x * k, l.spin.y * k + Math.sin(shell.t * 0.9 + i) * 0.15 * u, l.spin.z * k);
      l.mesh.visible = u > 0;
    });
  }
}
