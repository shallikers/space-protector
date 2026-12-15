/**
 * How far forward each thing is drawn on the play plane.
 *
 * Every model gets its own depth, so when two overlap one is drawn in front of
 * the other and they never pass through each other. Each pool has a band, and
 * each object in it a slot. Slots are spaced wider than the model is deep at
 * its largest: a lander's ring, a man's parachute as it crumples, and the ship
 * with its wings, flame and shield as it turns.
 *
 * The camera sees depths from -1500 to 2500. From the back:
 *   title letters, darts, missiles, eggs, men, landers, ship, beams,
 *   explosions, the dynamite in flight, GAME OVER, and the smart bomb's flash.
 */
export const DEPTH = {
  title: -1495,
  /** A dart is about 10 deep. */
  dart: (i: number): number => -1440 + i * 11,
  /** A missile is about 4 deep. */
  missile: (i: number): number => -778 + i * 4,
  /** An egg is about 36 deep. */
  egg: (i: number): number => -565 + i * 40,
  /** A man's parachute is up to 48 deep as it crumples. */
  man: (i: number): number => -440 + i * 50,
  /** A lander's ring is 40 deep. */
  lander: (i: number): number => 60 + i * 44,
  /** A lander's beam, just behind it, in the gap before the next lander's slot. */
  beamBehind: 22,
  /** The ship reaches 56 either way as it turns, so it has room to 574 behind and 686 in front. */
  ship: 630,
  beam: 700,
  explosionShards: 720,
  explosionRings: 730,
  explosionSmoke: 740,
  explosionFire: 750,
  dynamite: 790,
  gameOver: 870,
  flash: 1000,
} as const;
