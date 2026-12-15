/**
 * The two key layouts from docs/requirements.md section 5.3.
 *
 * Keys are named by `KeyboardEvent.code`, which names the physical key, so the
 * layout works the same on any keyboard language.
 */
import type { Action } from './actions';

export type KeyLayoutName = 'planetoid' | 'arrows';

export type KeyLayout = Readonly<Partial<Record<Action, readonly string[]>>>;

/** Keys shared by both layouts. Tab is the smart bomb in both, so it is always in the same place. */
const shared: KeyLayout = {
  smartBomb: ['Tab'],
  pause: ['Escape'],
  switchTopBar: ['KeyB'],
  switchFlightModel: ['KeyF'],
  switchKeyLayout: ['KeyK'],
  toggleHelp: ['KeyH'],
};

export const KEY_LAYOUTS: Readonly<Record<KeyLayoutName, KeyLayout>> = {
  planetoid: {
    ...shared,
    up: ['KeyA'],
    down: ['KeyZ'],
    left: ['Comma'],
    right: ['Period'],
    thrust: ['ShiftLeft', 'ShiftRight'],
    reverse: ['Space'],
    fire: ['Enter', 'NumpadEnter'],
  },
  arrows: {
    ...shared,
    up: ['ArrowUp'],
    down: ['ArrowDown'],
    // With the arrow keys, holding a direction thrusts that way, and pressing
    // the opposite direction reverses. So there are no separate thrust or reverse keys.
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
    fire: ['Space'],
  },
};

/** A readable name for each layout, for the help panel. */
export const KEY_LAYOUT_LABELS: Readonly<Record<KeyLayoutName, string>> = {
  planetoid: 'Planetoid keys',
  arrows: 'Arrow keys',
};
