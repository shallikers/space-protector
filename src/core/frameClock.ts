/**
 * Smooths the time between frames.
 *
 * The browser reports each frame's time with a small wobble, even when the
 * screen refreshes at a steady rate. Moving the world by speed × that time
 * turns the wobble into a visible shudder at high speed.
 *
 * The clock learns the screen's refresh period, then snaps each frame's time
 * to a whole number of periods. Any difference is carried forward and paid
 * back a little at a time, so game time stays in step with real time.
 */
export class FrameClock {
  /** The learned refresh period, in seconds. Starts at 60 Hz. */
  period = 1 / 60;
  /** Real time not yet given to the game, in seconds. Can be negative. */
  #debt = 0;

  /** How close a frame must be to a whole number of periods to be snapped, as a fraction of a period. */
  static readonly snapWindow = 0.25;
  /** How quickly the period follows the frame times. */
  static readonly learnRate = 0.05;
  /** The share of the debt paid back each frame. */
  static readonly payBack = 0.1;

  /** Takes the raw time since the last frame and returns the smoothed time, both in seconds. */
  tick(raw: number): number {
    if (!(raw > 0)) return 0;
    const p = this.period;
    // Learn the period from every frame not much longer than one period.
    // Frames far shorter mean a faster screen than thought, so learn those quickly.
    if (raw < p * 0.7) this.period += (raw - p) * FrameClock.learnRate * 4;
    else if (raw < p * 1.4) this.period += (raw - p) * FrameClock.learnRate;
    const n = Math.max(1, Math.round(raw / this.period));
    const snapped = n * this.period;
    if (Math.abs(raw - snapped) > this.period * FrameClock.snapWindow) {
      // Too far off to be a wobble: a real hitch. Use the raw time.
      this.#debt = 0;
      return raw;
    }
    this.#debt += raw - snapped;
    const pay = this.#debt * FrameClock.payBack;
    this.#debt -= pay;
    return snapped + pay;
  }
}
