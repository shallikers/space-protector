/** The five districts of each theme, in order along the world. */
import type { ThemeId } from '../../themes/themes';
import { BLADE } from './blade';
import type { District } from './district';
import { DREDD } from './dredd';
import { GLASS } from './glass';
import { HARBOUR } from './harbour';
import { OCEAN } from './ocean';
import { TOKYO } from './tokyo';
import { VALLEY } from './valley';

export type { District } from './district';

export const DISTRICTS: Readonly<Record<ThemeId, readonly District[]>> = {
  valley: VALLEY,
  ocean: OCEAN,
  glass: GLASS,
  blade: BLADE,
  harbour: HARBOUR,
  dredd: DREDD,
  tokyo: TOKYO,
};
