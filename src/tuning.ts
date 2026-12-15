/**
 * The tuning file.
 *
 * Every number that sets the feel of the game lives here, away from the code,
 * so it can be changed without hunting through the game's logic.
 *
 * Units:
 * - Distances in the world are "world units". One screen is `screenWidth` units wide.
 * - Times are in seconds. Speeds are world units per second.
 * - Sizes on the panel are in "design pixels", on a 1280 by 720 stage.
 *   The stage is scaled to fit the window, so these are proportions, not real pixels.
 * - Colours are hex numbers, from the palette in docs/requirements.md section 4.2.
 */
export const tuning = {
  world: {
    /** How many screens wide the world is, before it wraps round. */
    screens: 5,
    /** The width of one screen, at the play plane. */
    screenWidth: 32,
  },

  camera: {
    /** The camera's vertical field of view, in degrees. Lower is flatter. */
    fieldOfView: 30,
    /** Planetoid camera: how far in from the back edge the ship sits at cruising speed. */
    planetoidBackOffset: 0.25,
    /** Planetoid camera: how far in from the back edge the ship sits at top speed. */
    planetoidTopSpeedOffset: 0.5,
    /** Planetoid camera: how long the sweep across the screen takes on reverse. */
    planetoidSweepTime: 0.55,
    /** Classic camera: the view scrolls when the ship is this close to an edge, as a share of the screen. */
    classicEdgeMargin: 0.2,
  },

  ship: {
    /** Planetoid flight: the slow forward drift with no thrust. */
    cruiseSpeed: 4,
    /** The top speed under full thrust. */
    topSpeed: 30,
    /** How quickly thrust builds speed. */
    thrustAcceleration: 22,
    /** How quickly speed falls away with no thrust. */
    drag: 14,
    /** Up and down speed. */
    climbSpeed: 11,
    /** How quickly the ship reaches its climb speed. */
    climbAcceleration: 70,
    /** How long the barrel roll takes when the ship reverses. */
    rollTime: 0.55,
    /** The bank, in degrees, when climbing or diving. */
    bankAngle: 22,
    /** How quickly the bank eases in and out. */
    bankEase: 8,
    /** The lowest the ship flies, above the ground line. */
    minHeight: 1.6,
    /** The gap kept between the ship and the top of the view. */
    topGap: 0.8,
    /** The length of the ship model. */
    length: 2.4,
    /** How quickly the jets flare up and die down. */
    jetEase: 6,
    /** The jet flame's length at idle, and how much it grows at full thrust. */
    jetIdleLength: 0.25,
    jetThrustLength: 1.5,
    /** How much the jet flame flickers, from 0 (steady) to 1. */
    jetFlicker: 0.15,
    /** How far the ship is tipped towards the viewer, in degrees, so the tops of the wings show. */
    viewTilt: 28,
  },

  terrain: {
    /** The seed for the placeholder mountains, so they look the same every time. */
    seed: 1982,
    /** The ground strip in front of the mountains, where the men will stand. */
    groundHeight: 0.9,
    groundDepth: -1.5,
    groundColour: 0x2a1626,
    /**
     * The mountain rows, from front to back.
     * Depth is how far behind the play plane the row sits. Deeper rows scroll slower,
     * which is the parallax. Peaks are heights above the ground line.
     */
    rows: [
      { depth: -5, peakMin: 1.8, peakMax: 4.2, peaks: 26, colour: 0x9a5233 },
      { depth: -16, peakMin: 2.2, peakMax: 5.2, peaks: 22, colour: 0x55477a },
      { depth: -34, peakMin: 3.8, peakMax: 6.6, peaks: 18, colour: 0x2c1b3c },
    ],
  },

  light: {
    /** The angled light that lights the mountains and the ship. */
    colour: 0xffe6c4,
    intensity: 2.6,
    /** Where the light comes from: up, left and towards the viewer. */
    direction: [-0.55, 0.65, 0.5] as const,
    ambientColour: 0x6a58a8,
    ambientIntensity: 0.9,
  },

  starfield: {
    count: 520,
    depth: -90,
    size: 1.6,
    colour: 0xdcd6ff,
  },

  colours: {
    skyTop: 0x07061c,
    skyBottom: 0x2a1450,
    shipHull: 0xd6dbe6,
    shipStripe: 0xff4fa8,
    jet: 0xff8a2a,
    radarLine: 0x5fe8ff,
    radarTerrain: 0x9a5233,
    radarShip: 0xffffff,
    shipDetail: 0x2a2f45,
    smartBomb: 0xff7ac0,
    smartBombCap: 0xffc21f,
    groundEdge: 0x6a3a2c,
    radarBackground: 0x04051a,
    panelTop: 0x2a0f4a,
    panelBottom: 0x0a0b2e,
    panelBevel: 0x8f78c4,
    panelLabel: 0x8f5d10,
    consoleBoxFill: 0x07081f,
  },

  panel: {
    /** The thin frame round the whole stage. */
    frame: 14,
    /** The console of instruments below the windscreen. */
    consoleHeight: 100,
    /** The gap between the windscreen and the console. */
    consoleGap: 10,
    /** The height of the top bar, when the scores sit in their own panel strip. */
    topBarHeight: 58,
    /** The size of the cut corners on the windscreen. */
    chamfer: 34,
    /** The space inside each console box, round its contents. */
    boxPadding: 8,
    /** The narrowest the ships and smart bomb boxes may be. */
    minSideBox: 150,
    /** The width of each score box in the panel strip. */
    scoreBoxWidth: 310,
    /** The console models: the length of each small ship, the gap between models, and the bombs' spin speed. */
    iconShipLength: 36,
    iconSpacing: 48,
    bombSpin: 0.8,
    /** How many ships and smart bombs the placeholder console shows. */
    placeholderShips: 3,
    placeholderBombs: 3,
  },
} as const;

export type Tuning = typeof tuning;
