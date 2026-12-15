/**
 * A district: one of the five scenes along the foot of the world.
 * It draws itself on the backdrop's current canvas, around its own origin,
 * at time t in seconds.
 */
export type District = (t: number) => void;
