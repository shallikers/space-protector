/**
 * The backdrop themes: their looks, as data.
 *
 * These are the seven line-up themes from the version 5 demo, in the agreed
 * order. Each look below is the final one after the demo's review rounds.
 * The drawing code in src/backdrop reads these values. The districts and
 * strips each theme draws are named here and drawn by the painters there.
 */
import { GROUND_LINE, VW } from '../game/world';

export const LINEUP = ['valley', 'ocean', 'glass', 'blade', 'harbour', 'dredd', 'tokyo'] as const;
export type ThemeId = (typeof LINEUP)[number];

/** A mountain range: lit, shadow and snow colours, the snow line (0 for none), the height and the shape. */
export interface RangeLook {
  colours: readonly [string, string, string];
  snow: number;
  height: number;
  shape: RangeShape;
}

export interface RangeShape {
  /** How many waves make up the ridge, how much the broad ones are damped, roughness and sharpness of the peaks. */
  harmonics?: number;
  lowK?: number;
  rough?: number;
  sharp?: number;
  /** Peaks are cut off at this height, for flat-topped mesas. */
  plateau?: number;
  /** Where the valleys bottom out, as a share of the height. */
  floor?: number;
  /** Structures built on the ridge. */
  extras?: 'alienSpires';
}

/** A low-poly sea between the back range and the shore. */
export interface SeaLook {
  horizon: number;
  deep: string;
  light: string;
  far: string;
  glint: string;
  /** How calm it is: smaller is calmer. */
  calm: number;
  /** Glowing wave crests, the reef glow below, and the city's wobbling reflection. */
  edge?: boolean;
  reef?: boolean;
  wobble?: boolean;
}

export type StripName = 'glassBack' | 'glassMid' | 'bladeBack' | 'bladeMid' | 'harbourSkyline' | 'megaFar' | 'megaBack' | 'sprawl' | 'tokyoSkyline' | 'tokyoMid';

/** The things that cross the distant sky now and then. */
export type SkyActKind = 'jet' | 'birds' | 'shooting' | 'rays' | 'heli' | 'gulls' | 'spinner' | 'blimp' | 'hwagon';

/** The shapes the radar uses to mark each of the five districts. */
export type RadarIcon = 'house' | 'cross' | 'spire' | 'tee' | 'tree' | 'flat' | 'tower' | 'dish' | 'tank' | 'dome' | 'saucer';

export interface ThemeLook {
  id: ThemeId;
  name: string;
  /** The districts are drawn at this scale. */
  scale: number;
  /** The sky: top, middle and horizon colours. */
  sky: readonly [string, string, string];
  /** How bright the stars are, from 0 (none) to 1. */
  stars: number;
  far: RangeLook;
  middle: RangeLook;
  /** What stands in for the back range: a pre-drawn strip, or the range itself. */
  farStrip?: StripName;
  /** An extra strip between the back and middle ranges. */
  backStrip?: StripName;
  backBase?: number;
  /** What stands in for the middle range. */
  middleKind: 'range' | 'strip' | 'sea';
  middleStrip?: StripName;
  sea?: SeaLook;
  /** The low hills in front of the districts, or null for open water. */
  hills: string | null;
  ground: string;
  /** The bright edge along the ground line. */
  lip: string;
  /** The radar's terrain colour. */
  radar: string;
  /** The men's colours: their body and their limbs. */
  men: readonly [number, number];
  /** The sky activity: each is picked at random from this list. */
  acts: readonly SkyActKind[];
  /** The radar icons for the five districts. */
  icons: readonly [RadarIcon, RadarIcon, RadarIcon, RadarIcon, RadarIcon];
  /** How heavy the rain is, from 0 (none). */
  rain: number;
  /** Sky features. */
  sun?: readonly [number, number];
  moon?: readonly [number, number, number];
  shell?: boolean;
  clouds?: string;
  /** Effects drawn over the back strip. */
  holograms?: boolean;
  smoke?: boolean;
  dataLines?: boolean;
}

/** The men are gold, unless a theme says otherwise. */
export const MEN_GOLD: readonly [number, number] = [0xffe08a, 0xb8964a];

/** Black placeholder colours, for a range a strip or the sea stands in for. Its shape still sets the random sequence. */
const HIDDEN: RangeLook = { colours: ['#000000', '#000000', '#000000'], snow: 0, height: 10, shape: {} };

export const THEMES: Readonly<Record<ThemeId, ThemeLook>> = {
  valley: {
    id: 'valley', name: 'Green Valley', scale: 1.35, sky: ['#0A1430', '#2A4A78', '#E8A070'], stars: 0.35, shell: true,
    far: { colours: ['#7C93B8', '#2E3E5E', '#E8EEF8'], snow: 0.8, height: 108, shape: { harmonics: 40, lowK: 3, rough: 1.05, sharp: 1.45 } },
    middle: { colours: ['#4F7A46', '#1A3320', '#FFFFFF'], snow: 0, height: 60, shape: { harmonics: 24, lowK: 2, rough: 1.4, sharp: 0.95 } },
    middleKind: 'range',
    hills: '#24401F', ground: '#13200F', lip: 'rgba(255,210,120,.45)', radar: '#9AE070', men: MEN_GOLD, rain: 0,
    acts: ['jet', 'birds', 'shooting'], icons: ['house', 'cross', 'spire', 'tree', 'tee'],
  },
  ocean: {
    id: 'ocean', name: 'Alien Ocean', scale: 1.3, sky: ['#01060E', '#04182A', '#1A6070'], stars: 0.7,
    far: { colours: ['#3A5E66', '#0E2228', '#BFE8E0'], snow: 0, height: 108, shape: { harmonics: 36, lowK: 3, rough: 1.0, sharp: 1.35, floor: -0.15, extras: 'alienSpires' } },
    middle: HIDDEN, middleKind: 'sea',
    sea: { horizon: GROUND_LINE - 82, deep: '#020E16', light: '#1E6E7A', far: '#124654', glint: '#9FFFF0', calm: 0.85, edge: true, reef: true },
    hills: null, ground: '#3A3E36', lip: 'rgba(150,255,230,.55)', radar: '#5FE8D8', men: MEN_GOLD, rain: 0,
    acts: ['rays', 'rays', 'shooting'], icons: ['saucer', 'tree', 'dome', 'flat', 'spire'],
  },
  glass: {
    id: 'glass', name: 'City of Glass', scale: 1, sky: ['#1A1C4A', '#7464A8', '#F4B090'], stars: 0.1, sun: [VW * 0.28, GROUND_LINE - 70],
    far: { colours: ['#A496C4', '#5E5288', '#ECE2F4'], snow: 0, height: 92, shape: { harmonics: 36, lowK: 3, rough: 1.05, sharp: 1.3 } },
    middle: HIDDEN, backStrip: 'glassBack', middleKind: 'strip', middleStrip: 'glassMid',
    hills: '#C4BED8', ground: '#6E6A88', lip: 'rgba(232,40,40,.8)', radar: '#E83A3A', men: MEN_GOLD, rain: 0,
    acts: ['heli', 'gulls', 'jet'], icons: ['flat', 'tower', 'flat', 'cross', 'dish'],
  },
  blade: {
    id: 'blade', name: 'Rain City', scale: 1, sky: ['#03050A', '#0C121C', '#26303E'], stars: 0,
    far: { colours: ['#2A3240', '#0E1218', '#8A94A4'], snow: 0, height: 96, shape: { harmonics: 40, lowK: 3, rough: 1.05, sharp: 1.3 } },
    middle: HIDDEN, backStrip: 'bladeBack', middleKind: 'strip', middleStrip: 'bladeMid',
    hills: '#080B12', ground: '#06080C', lip: 'rgba(255,150,60,.45)', radar: '#FF9A4A', men: MEN_GOLD, rain: 0.14,
    acts: ['spinner', 'spinner', 'blimp'], icons: ['spire', 'tank', 'flat', 'tower', 'house'],
  },
  harbour: {
    id: 'harbour', name: 'Neon Harbour', scale: 1, sky: ['#01030C', '#04102C', '#0C2856'], stars: 0.4, moon: [VW * 0.64, 110, 30], holograms: true,
    far: { colours: ['#16224A', '#070C1E', '#4A5A8A'], snow: 0, height: 100, shape: { harmonics: 30, lowK: 3, rough: 1.0, sharp: 1.2 } },
    middle: HIDDEN, backStrip: 'harbourSkyline', backBase: GROUND_LINE - 56, middleKind: 'sea',
    sea: { horizon: GROUND_LINE - 56, deep: '#020614', light: '#0E2A5A', far: '#081A40', glint: '#BFE8FF', calm: 0.35, wobble: true },
    hills: null, ground: '#0A0E1E', lip: 'rgba(95,232,255,.6)', radar: '#5FE8FF', men: MEN_GOLD, rain: 0,
    acts: ['spinner', 'heli', 'blimp'], icons: ['saucer', 'flat', 'spire', 'flat', 'saucer'],
  },
  dredd: {
    id: 'dredd', name: 'Mega-City', scale: 1, sky: ['#05060E', '#121830', '#3A3450'], stars: 0.15, clouds: 'rgba(16,18,30,.8)', smoke: true,
    far: HIDDEN, farStrip: 'megaFar', backStrip: 'megaBack', middle: HIDDEN, middleKind: 'strip', middleStrip: 'sprawl',
    hills: '#1E1E26', ground: '#16161C', lip: 'rgba(255,194,31,.6)', radar: '#FFC21F', men: MEN_GOLD, rain: 0,
    acts: ['hwagon', 'hwagon', 'jet'], icons: ['tower', 'flat', 'spire', 'tower', 'flat'],
  },
  tokyo: {
    id: 'tokyo', name: 'Neo-Tokyo', scale: 1, sky: ['#080104', '#240408', '#5A0C10'], stars: 0.2, dataLines: true,
    far: { colours: ['#4A2A2E', '#1A0A0C', '#AA8888'], snow: 0, height: 96, shape: { harmonics: 36, lowK: 3, rough: 1.0, sharp: 1.3 } },
    middle: HIDDEN, backStrip: 'tokyoSkyline', middleKind: 'strip', middleStrip: 'tokyoMid',
    hills: '#10060A', ground: '#0A0406', lip: 'rgba(255,40,60,.6)', radar: '#FF3A4A', men: MEN_GOLD, rain: 0,
    acts: ['spinner', 'heli'], icons: ['dome', 'flat', 'dish', 'tower', 'flat'],
  },
};

/** The theme for a level: the line-up moves on every few levels, and starts again after the last. */
export function themeForLevel(level: number, levelsPerTheme: number): ThemeId {
  const index = Math.floor((Math.max(1, level) - 1) / levelsPerTheme) % LINEUP.length;
  return LINEUP[index] ?? LINEUP[0];
}

/** The next theme along the line-up, wrapping round. */
export function nextTheme(id: ThemeId): ThemeId {
  return LINEUP[(LINEUP.indexOf(id) + 1) % LINEUP.length] ?? LINEUP[0];
}
