/** Small helpers for smooth movement. */

/** Moves `current` towards `target` by at most `maxStep`, without overshooting. */
export function moveTowards(current: number, target: number, maxStep: number): number {
  if (Math.abs(target - current) <= maxStep) return target;
  return current + Math.sign(target - current) * maxStep;
}

/** Eases `current` towards `target`. A higher rate gets there faster. Frame-rate independent. */
export function ease(current: number, target: number, rate: number, dt: number): number {
  return target + (current - target) * Math.exp(-rate * dt);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** The state of a smooth follower: where it is and how fast it is moving. */
export interface Follower {
  value: number;
  velocity: number;
}

/**
 * A critically damped spring: it reaches the target smoothly, with no bounce.
 * `smoothTime` is roughly how long it takes to get there.
 * This is the same method game engines use for smooth camera follow.
 */
export function smoothFollow(follower: Follower, target: number, smoothTime: number, dt: number): void {
  const omega = 2 / Math.max(smoothTime, 1e-4);
  const x = omega * dt;
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = follower.value - target;
  const temp = (follower.velocity + omega * change) * dt;
  follower.velocity = (follower.velocity - omega * temp) * decay;
  follower.value = target + (change + temp) * decay;
}
