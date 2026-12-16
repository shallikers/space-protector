/**
 * The tuning file.
 *
 * Every number that sets the feel of the game lives here, away from the code,
 * so it can be changed without hunting through the game's logic.
 *
 * The numbers come from the version 5 demo that Steve reviewed.
 *
 * Units:
 * - Distances are "view pixels". The main view is 1232 by 568 of them, and the
 *   world is five views wide. Heights count up from the middle of the view.
 * - Times are in seconds. Speeds are view pixels per second.
 * - The stage round the view is 1280 by 720 "design pixels", scaled to fit the window.
 */
export const tuning = {
  view: {
    /** The main view, in view pixels. */
    width: 1232,
    height: 568,
    /** How many views wide the world is, before it wraps round. */
    worldScreens: 5,
    /** The ground strip at the bottom of the view, where the men stand. */
    groundHeight: 22,
  },

  parallax: {
    /** How fast each backdrop layer scrolls, as a share of the play plane's speed. */
    far: 0.3,
    back: 0.42,
    middle: 0.55,
    districts: 0.8,
    /** The districts are drawn at this share of their full size, so the men stay visible. */
    districtScale: 0.5,
    foreground: 0.68,
    /** The stars scroll at this share, and repeat every view width. */
    stars: 0.2,
  },

  radar: {
    /** The size of the small pictures of the districts along the radar's foot, against their size on the main screen. */
    pictures: 0.32,
    /** The flashing ring round a lander that is taking a man: its size in pixels, how far it pulses out, and how many flashes a second. */
    ringSize: 6,
    ringPulse: 3,
    ringFlash: 3,
  },

  ship: {
    /** Planetoid flight: the speed with no thrust. */
    cruise: 170,
    maxSpeed: 1000,
    acceleration: 640,
    drag: 420,
    /** Up and down speed, and how quickly the ship reaches it. */
    climb: 340,
    climbEase: 9,
    /** The bank when climbing or diving, in radians. */
    bank: 0.55,
    /** The extra bank in the middle of a turn, in radians. */
    turnBank: 0.7,
    /** How quickly the bank follows the climb. */
    bankEase: 6,
    /** How long the quick turn takes on reverse. */
    turnTime: 0.45,
    /** On reverse, the speed drops to this share (Planetoid flight keeps at least the cruise speed). */
    reverseKeepPlanetoid: 0.45,
    reverseKeepClassic: 0.4,
    /** The ship's model size. */
    scale: 21,
    /** The lowest the ship flies, above the ground line, and the gap kept below the top of the view. */
    minHeight: 46,
    topGap: 30,
    /** Where a new game starts: a share of the world across, and a height. */
    startX: 0.08,
    startY: 40,
    /** At the start of a game the ship flies in fast for this long, then control is handed over. */
    flyInTime: 1.2,
    flyInSpeed: 0.7,
    /** The jet flame's length: a base, plus a share for speed, plus a boost while thrusting. */
    flameBase: 0.5,
    flameSpeed: 0.9,
    flameThrust: 0.35,
  },

  classic: {
    /** Classic flight: the view scrolls when the ship is this close to an edge. */
    edge: 220,
    maxSpeed: 900,
    acceleration: 900,
    drag: 700,
  },

  camera: {
    /** Planetoid camera: how far in from the back edge the ship sits, at cruise and at top speed. */
    backAtCruise: 0.14,
    backAtMax: 0.42,
    /** How quickly the Planetoid camera settles once a turn is over. */
    sweep: 2.6,
  },

  laser: {
    /** The beam's length, as a share of the view width. */
    range: 0.58,
    /** How long a beam lasts, and how long its white-hot core shows. */
    life: 0.5,
    flash: 0.07,
    /** How many beams can be on screen at once. */
    maxBeams: 5,
    /** Where the beam starts, ahead of the ship's centre, and how far above it. */
    noseOffset: 44,
    heightOffset: 2,
    /** How close a target must be to the beam's line to be hit. */
    hitDarts: 14,
    hitLanders: 22,
    hitEggs: 15,
    hitMen: 12,
    /** How far behind the nose a target can still be hit. */
    hitBehind: 12,
  },

  landers: {
    count: 12,
    score: 100,
    /** Their slow drift along the world. */
    drift: 60,
    /** How many hover over the home screen. */
    homeCount: 6,
    /** Their path: random heights between these, one every leg of at least legMin plus up to legExtra along the world. */
    flightLow: -150,
    flightHigh: 210,
    legMin: 220,
    legExtra: 340,
    /** The lowest they fly above the ground line, and the gap kept below the top of the view. */
    minHeight: 60,
    topGap: 40,
    /** Flocking: how far a lander sees its neighbours, how hard it steers away, the spring and damping that bring it back to its path, and the furthest it is ever pushed off it. */
    sight: 110,
    steer: 900,
    steerSpring: 8,
    steerDamping: 4.5,
    steerReach: 120,
    scale: 19,
  },

  eggs: {
    count: 3,
    score: 1000,
    /** How many darts hatch from a shot egg. */
    hatch: 10,
    drift: 25,
    minY: 40,
    rangeY: 140,
    bob: 20,
    /** A little smaller than a lander, lying on its side, and how fast it spins about its long axis. */
    scale: 12,
    spin: 1.6,
    /** The length of one Morse dot, for the light on top of each egg. */
    morseDot: 0.14,
    /** The word the light spells out, over and over. */
    morseWord: 'PROTECTOR',
  },

  darts: {
    score: 150,
    /** The pool size: the most darts there can be at once. */
    max: 60,
    speed: 360,
    /** The largest steering force a dart can put out. */
    turn: 520,
    /** The speed a dart hatches at. */
    hatchSpeed: 200,
    /** Boids: how far a dart sees its flock-mates, and how close is too close. */
    sight: 120,
    personalSpace: 34,
    separation: 4000,
    cohesion: 1.2,
    alignment: 0.8,
    /** How hard the swarm is pulled towards the ship. */
    chase: 2.2,
    /** The lowest and highest they fly. */
    minHeight: 30,
    topGap: 20,
    scale: 30,
  },

  men: {
    count: 10,
    scale: 16,
    /** How far each man is jittered from an even spread. */
    jitter: 300,
    /** Parachuting in: how far above the top of the view they start, and the spread of heights. */
    dropFrom: 20,
    dropSpread: 70,
    /** They fall fast, then the parachute opens this high above the ground and they float down slowly. */
    fallSpeed: 800,
    openHeight: 180,
    floatSpeed: 140,
    /** How long the parachute takes to open, how long his knees stay bent on landing, and how long the parachute takes to crumple and fade. */
    chuteOpenTime: 0.25,
    landTime: 0.45,
    crumpleTime: 0.9,
    /** On the ground: walking speed, and the time between turns, at least, plus up to the extra. */
    walkSpeed: 14,
    turnMin: 3,
    turnExtra: 6,
    /** He waves when the ship passes this close, for this long. */
    waveReach: 160,
    waveTime: 1.6,
    /**
     * Where the laser hits him, measured up from his feet. His model is drawn 10 below
     * that height, so this puts the hit on the middle of his body as drawn.
     */
    middle: 1,
    /** Falling with no parachute: gentle gravity, his top speed, and the fall that kills him. */
    gravity: 70,
    fallMax: 120,
    deadlyFall: 150,
    /** When a lander comes for him: how long he points, then fires his little gun, before he cowers. */
    pointTime: 0.9,
    gunTime: 1.2,
    /** Set down: how long he celebrates with his arms up. */
    celebrateTime: 1.4,
  },

  mutants: {
    score: 150,
    /** Its speed along the world, well above the ship's cruise, and how fast it can climb or dive. */
    speed: 600,
    climb: 380,
    /**
     * It moves erratically: every so often (at least jinkMin seconds, plus up to jinkExtra)
     * it jinks to a new height up to jinkHeight above or below the ship, and its speed
     * jumps by up to surge either way. Within lungeRange of the ship it lunges at it, level.
     */
    jinkMin: 0.2,
    jinkExtra: 0.5,
    jinkHeight: 80,
    surge: 0.25,
    lungeRange: 160,
    /** Its look: how fast it spins, how fast its dome flashes, and how fast and far its legs swing. */
    spin: 4.5,
    flashRate: 14,
    legRate: 9,
    legSwing: 0.45,
    /** It turns to chase the ship only once it is this far past it, so it overshoots and comes back. */
    turnGap: 120,
  },

  abduction: {
    /** How many men can be taken at once: this many at first, one more each biome, up to the most. */
    startLimit: 2,
    maxLimit: 4,
    /** After an abduction starts, and at the start of a game, no lander may start one for at least restMin seconds, and up to restExtra more. */
    restMin: 10,
    restExtra: 10,
    /** A lander starts an abduction when it passes this close over a man. */
    startReach: 10,
    /** Its slow, straight moves: down to the man, and up with him. */
    descendSpeed: 55,
    riseSpeed: 42,
    /** How far above his feet the lander's centre is when it grabs him, and where he hangs while carried. */
    grabHeight: 40,
    carryDrop: 36,
    /** He freezes in the beam once the lander is this close to grabbing him. */
    freezeGap: 30,
  },

  rescue: {
    /** How far the ship reaches out to catch a falling man. */
    reach: 8,
    /** Hanging from the cable: how far below the ship his feet are, where the first man holds on, and how much further forward each next man holds. */
    hangDrop: 52,
    firstHold: -14,
    holdStep: 15,
    /** How quickly a man slides to his place on the cable. */
    holdFollow: 8,
    /** His legs swing with the ship: how far for its speed, how stiff the swing is, and how quickly it settles. */
    swingPerSpeed: 0.0006,
    swingStiffness: 30,
    swingDamping: 3,
    /** Set down: the men let go once their feet are this close to the ground, one every this many seconds. */
    setDownHeight: 14,
    letGoGap: 0.35,
    /** Each lands at least this share of the view's width from any man on the ground. */
    spacing: 0.05,
    /** Points: catching a man, and setting one down, times the number set down together. */
    catchScore: 500,
    setDownScore: 500,
  },

  smartBombs: 3,

  missiles: {
    /** The most missiles in flight at once. */
    pool: 48,
    /** Each flies this share of the play area's height in this many seconds, then disappears. */
    rangeShare: 0.3,
    life: 0.75,
    /** The wait between one volley and the next: at least gapMin, plus up to gapExtra. */
    gapMin: 0.5,
    gapExtra: 1.5,
    /** The late burst: how close to the ship it starts, how quickly it builds, how sharply it can turn, and its top speed as a multiple. */
    burstRange: 40,
    burstRise: 0.15,
    burstTurn: 0.8,
    burstBoost: 1.3,
    /** How far a missile reaches out to touch the ship. */
    reach: 4,
    scale: 16,
  },

  danger: {
    /** The ship's hit box, an oval this long and this tall either side of its centre. */
    shipHalfLength: 30,
    shipHalfHeight: 11,
    /** How far each kind of invader reaches out to touch the ship. */
    reachLander: 16,
    reachEgg: 20,
    reachDart: 6,
    /** When the ship is lost, time slows to this share for this long, in real seconds. */
    slowMotion: 0.3,
    slowTime: 1,
    /** The wait after the ship is lost before the next one flies in, or GAME OVER shows. */
    nextShipDelay: 2.6,
    /** The shield after the fly-in, so the player is never killed on arrival. Its glow fades over this time. */
    shieldTime: 2,
    /** How long the radar flashes when the ship is lost, and how fast it strobes. */
    radarFlash: 1,
    radarStrobe: 40,
    /** The ship's parts flying apart: how long they last, how fast they fly and spin, and how hard they fall. */
    wreckLife: 1.6,
    wreckSpeed: 16,
    wreckSpin: 14,
    wreckGravity: 1.6,
    /** The same for the small ship on the console. */
    consoleWreckLife: 1.4,
    consoleWreckSpeed: 5,
    /** How long a won ship or smart bomb takes to fly into place on the console. */
    consoleFlyTime: 0.9,
    /** How strongly the shield glows: its fill and its edges. */
    shieldFill: 0.22,
    shieldEdge: 0.55,
    /** How fast the shield turns about the ship's nose-to-tail line, in radians a second. */
    shieldSpin: 1.1,
    /** GAME OVER: the pause before the first letter, the gap between letters, and each letter's flight. */
    overStart: 0.4,
    overStagger: 0.12,
    overFlight: 1.1,
  },

  bomb: {
    /** How long the dynamite flies before it goes off, and the slow motion while it flies. */
    throwTime: 0.75,
    slowMotion: 0.18,
    /** The blast front's speed: targets further away go off a little later. */
    waveSpeed: 1400,
    /** How long the white flash lasts after the blast. */
    flash: 0.45,
  },

  explosions: {
    /** How quickly screen shake dies away. */
    shakeDecay: 5,
    /** Below this, the shake stops. */
    shakeMin: 0.3,
    /**
     * One explosion system in three sizes, plus the huge far blasts of the title screen.
     * fire, sparks, smoke and shards are particle counts. sp is the speed range, life the
     * lifetime range and s the size range. ring is the shockwave's radius (0 for none),
     * flash the glow's radius, shake the screen shake and core the first bright ball.
     */
    sizes: {
      small: { lift: 0, fire: 34, sp: [60, 220], life: [0.5, 1.1], s: [9, 26], grow: 1.8, sparks: 22, smoke: 10, shards: 12, ring: 0, flash: 150, flashLife: 0.5, shake: 0, core: 56, coreLife: 0.3, shardScale: 1 },
      medium: { lift: 0, fire: 95, sp: [70, 360], life: [0.8, 1.8], s: [14, 44], grow: 2, sparks: 60, smoke: 36, shards: 18, ring: 220, flash: 300, flashLife: 0.5, shake: 5, core: 110, coreLife: 0.3, shardScale: 1 },
      big: { lift: 0, fire: 240, sp: [50, 540], life: [1.4, 3], s: [18, 64], grow: 2.2, sparks: 140, smoke: 110, shards: 36, ring: 360, flash: 520, flashLife: 0.9, shake: 13, core: 200, coreLife: 0.5, shardScale: 1.6 },
      huge: { lift: 110, fire: 150, sp: [60, 780], life: [1.8, 3.6], s: [30, 92], grow: 2.4, sparks: 150, smoke: 120, shards: 30, ring: 640, flash: 900, flashLife: 1.3, shake: 7, core: 380, coreLife: 0.7, shardScale: 2.4 },
    },
    /** The particle pools: how many fire and spark particles, smoke particles and shards can be alive at once. */
    firePool: 2600,
    smokePool: 900,
    shardPool: 260,
    ringPool: 6,
  },

  game: {
    ships: 3,
    /** One more ship and one more smart bomb each time the biome changes, up to these. */
    maxShips: 6,
    maxBombs: 6,
    /** GAME OVER shows for this long. A key ends it early, once the letters have built. */
    gameOverTime: 6,
    gameOverSkip: 2.6,
    /** The high score to beat before anyone has played. */
    startingHigh: 50000,
    /** The backdrop theme moves along the line-up every this many levels. */
    levelsPerTheme: 3,
    /** The pause between clearing a level and the next one starting. */
    levelPause: 2.5,
  },

  shell: {
    /** How long the splash screen shows, unless a key is pressed. */
    splashTime: 3.2,
    /** How fast the splash screen drifts across the world. */
    splashDrift: 40,
    /** The attract mode camera sweep, in seconds from the S of SPACE to the last R of PROTECTOR. It eases like elastic into each turn. */
    sweepTime: 5,
    /** The share of each sweep spent speeding up, and again slowing down. The middle cruises at a steady top speed. */
    sweepRamp: 0.3,
    /** How the speed builds in each ramp. 1 is a straight line. Higher picks up quicker, then eases into top speed. */
    sweepPickup: 2,
    /** The time between far blasts behind the title letters, at least, plus up to the extra. */
    homeBlastEvery: 1,
    homeBlastExtra: 0.8,
    /** How long a level message shows. */
    startMessage: 2,
    levelMessage: 2.2,
    /** How long the theme name shows after the theme changes. */
    themeNote: 3,
  },
} as const;

export type Tuning = typeof tuning;
