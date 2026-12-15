/**
 * Arithmetic for a world that wraps round.
 *
 * The world runs from 0 to `width` and then joins back on to itself, like a
 * tape loop. Everything that moves keeps its position inside that range. When
 * something is drawn, it is drawn at whichever copy of its position is nearest
 * the camera, so nothing pops in or out at the join.
 */

/** Brings any position back into the range 0 (inclusive) to width (exclusive). */
export function wrap(x: number, width: number): number {
  const wrapped = x % width;
  return wrapped < 0 ? wrapped + width : wrapped;
}

/** The copy of position x that is nearest to the position `near`. */
export function nearestImage(x: number, near: number, width: number): number {
  return x + width * Math.round((near - x) / width);
}

/** The shortest signed distance from a to b, going either way round the world. */
export function wrappedDelta(from: number, to: number, width: number): number {
  return nearestImage(to, from, width) - from;
}
