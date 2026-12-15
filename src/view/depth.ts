/**
 * How far forward each thing is drawn on the play plane.
 *
 * Every model gets its own depth, so when two overlap one is drawn in front of
 * the other and they never pass through each other. Each pool has a band, and
 * each object in it a slot, spaced wider than the models are deep.
 *
 * The camera sees depths from -1500 to 2500. From the back:
 *   title letters, darts, eggs, men, landers, ship, beams, explosions, the
 *   dynamite in flight, GAME OVER, and the smart bomb's flash.
 */
export const DEPTH = {
  title: -1450,
  dart: (i: number): number => -1400 + i * 12,
  egg: (i: number): number => -660 + i * 44,
  man: (i: number): number => -520 + i * 38,
  lander: (i: number): number => -150 + i * 40,
  ship: 360,
  beam: 380,
  explosionShards: 400,
  explosionRings: 410,
  explosionSmoke: 420,
  explosionFire: 430,
  dynamite: 460,
  gameOver: 480,
  flash: 900,
} as const;
