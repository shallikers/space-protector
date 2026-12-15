/**
 * The actions the player can take. Game code asks about these, never about keys
 * or touches, so the same game runs from a keyboard or a touch screen.
 */
export const ACTIONS = [
  // Flying
  'up',
  'down',
  'left',
  'right',
  'thrust',
  'reverse',
  'fire',
  'smartBomb',
  // The title screen menu
  'menuUp',
  'menuDown',
  'menuSelect',
  // Back to the title screen from play
  'home',
  // Step to the next backdrop theme: T, or a tap away from the menu
  'nextTheme',
  // The demo's explosion keys on the title screen: 1, 2, 3 and 4
  'blastSmall',
  'blastMedium',
  'blastBig',
  'blastHuge',
] as const;

export type Action = (typeof ACTIONS)[number];

/** The state of every action for one frame. */
export interface ActionFrame {
  /** True while the action is held down. */
  held(action: Action): boolean;
  /** True only on the frame the action was first pressed. */
  pressed(action: Action): boolean;
  /** The title menu item tapped this frame, counted from 0, or null. A tap picks and acts, like Enter. */
  readonly menuPick: number | null;
  /** True if any key was pressed or the screen was tapped this frame. Used to skip the splash screen. */
  readonly anyPressed: boolean;
}
