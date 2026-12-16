/**
 * The two key layouts from docs/requirements.md section 5.3, as in the version 5 demo.
 *
 * Keys are named by `KeyboardEvent.code`, which names the physical key, so the
 * layout works the same on any keyboard language.
 */
import type { Action } from './actions';

export type KeyLayoutName = 'planetoid' | 'arrows';

export type KeyLayout = Readonly<Partial<Record<Action, readonly string[]>>>;

/**
 * Keys that work the same in both layouts. Tab is the smart bomb in both.
 * The menu takes both the arrows and A and Z, so either layout's hands can use it.
 */
export const SHARED_KEYS: KeyLayout = {
  smartBomb: ['Tab'],
  menuUp: ['ArrowUp', 'KeyA'],
  menuDown: ['ArrowDown', 'KeyZ'],
  menuSelect: ['Enter', 'NumpadEnter', 'Space'],
  home: ['Escape'],
  nextTheme: ['KeyT'],
  blastSmall: ['Digit1'],
  blastMedium: ['Digit2'],
  blastBig: ['Digit3'],
  blastHuge: ['Digit4'],
};

export const KEY_LAYOUTS: Readonly<Record<KeyLayoutName, KeyLayout>> = {
  planetoid: {
    ...SHARED_KEYS,
    up: ['KeyA'],
    down: ['KeyZ'],
    // The left and right arrows work too, as Comma and Full stop do.
    left: ['Comma', 'ArrowLeft'],
    right: ['Period', 'ArrowRight'],
    thrust: ['ShiftLeft', 'ShiftRight'],
    reverse: ['Space'],
    fire: ['Enter', 'NumpadEnter'],
  },
  arrows: {
    ...SHARED_KEYS,
    // A and Z climb and dive too, as in the Planetoid layout.
    up: ['ArrowUp', 'KeyA'],
    down: ['ArrowDown', 'KeyZ'],
    // With the arrow keys, holding the way the ship faces thrusts, and pressing
    // the other way reverses. So there are no separate thrust or reverse keys.
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
    fire: ['Space'],
  },
};

/** The key layout's name as the menu shows it. */
export const KEY_LAYOUT_LABELS: Readonly<Record<KeyLayoutName, string>> = {
  planetoid: 'PLANETOID',
  arrows: 'ARROWS',
};

/** Keys whose browser action is stopped, so the page does not scroll or move focus. */
export const BLOCKED_KEYS: ReadonlySet<string> = new Set(['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
