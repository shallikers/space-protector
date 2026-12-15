/**
 * Explosions, as the rules see them: a request for a blast of a given size at a
 * place, on the play plane or out on the far plane behind the back range.
 *
 * The rules only ask. The explosion views listen to `boom` and draw the fire,
 * smoke, shards and shockwave. The screen shake is a rule, since it moves the camera.
 */
import { Signal } from '../core/signal';
import { tuning } from '../tuning';
import type { World } from './world';

export type BlastSize = keyof typeof tuning.explosions.sizes;
export type BlastPlane = 'near' | 'far';

export interface BlastRequest {
  size: BlastSize;
  plane: BlastPlane;
  x: number;
  y: number;
  /** The colours of the flying shards. */
  tints: readonly number[];
}

export const DEFAULT_TINTS: readonly number[] = [0xffc21f, 0xff8a2a];

export class Blasts {
  readonly boomed = new Signal<BlastRequest>();
  /** Emitted when the far plane should be cleared, as when the theme changes. */
  readonly farCleared = new Signal<void>();
  readonly #world: World;

  constructor(world: World) {
    this.#world = world;
  }

  boom(size: BlastSize, x: number, y: number, tints: readonly number[] = DEFAULT_TINTS, plane: BlastPlane = 'near'): void {
    this.boomed.emit({ size, plane, x, y, tints });
    this.#world.shakeAmp = Math.max(this.#world.shakeAmp, tuning.explosions.sizes[size].shake);
  }

  clearFar(): void {
    this.farCleared.emit();
  }
}
