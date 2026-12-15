/**
 * The shape of the world, and the shared world state.
 *
 * The world is five views wide and wraps round, like a tape loop. Positions run
 * from 0 to WORLD. Heights count up from the middle of the view, as in the demo.
 * Everything is drawn at its copy nearest the camera, so the join is never seen.
 */
import { wrap, wrappedDelta } from '../core/wrap';
import { tuning } from '../tuning';

export const VW = tuning.view.width;
export const VH = tuning.view.height;
export const WORLD = VW * tuning.view.worldScreens;
/** The ground line, as a height. */
export const GROUND_Y = -VH / 2 + tuning.view.groundHeight;
/** The ground line, in backdrop pixels counted down from the top of the view. */
export const GROUND_LINE = VH - tuning.view.groundHeight;

/** The far plane: the back range of mountains, where the far blasts happen. It scrolls slower. */
export const PF = tuning.parallax.far;
export const LENF = WORLD * PF;

/** Brings any position back inside the world. */
export const wrapX = (x: number): number => wrap(x, WORLD);

/** Where a world position sits relative to the camera, going the short way round. */
export const rel = (x: number, camX: number): number => wrappedDelta(camX, x, WORLD);

/** The same for the far plane, which scrolls at a share of the speed. */
export const relF = (x: number, camX: number): number => wrap(x - camX * PF + LENF / 2, LENF) - LENF / 2;

/** The state every part of the game shares: where the camera is, slow motion and screen shake. */
export class World {
  camX = 0;
  /** 1 is normal speed. The smart bomb slows the game while it flies. */
  timeScale = 1;
  /** How hard the screen is shaking, and this frame's offset. */
  shakeAmp = 0;
  shake: [number, number] = [0, 0];

  /** Lets the shake die away, and picks this frame's offset. */
  updateShake(realDt: number, random: () => number = Math.random): void {
    const e = tuning.explosions;
    this.shakeAmp *= Math.exp(-e.shakeDecay * realDt);
    this.shake = this.shakeAmp > e.shakeMin ? [(random() - 0.5) * this.shakeAmp * 2, (random() - 0.5) * this.shakeAmp * 2] : [0, 0];
  }

  /** True if a world position is on screen, with a small margin. */
  onScreen(x: number): boolean {
    return Math.abs(rel(x, this.camX)) < VW / 2 + 30;
  }
}
