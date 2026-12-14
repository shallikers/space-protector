/**
 * The actions the player can take. Game code asks about these, never about keys,
 * so a phone version can drive the same actions from touch controls later.
 */
export const ACTIONS = [
  'up',
  'down',
  'left',
  'right',
  'thrust',
  'reverse',
  'fire',
  'smartBomb',
  'pause',
  // Demo switches. These stand in for the options menu until the shell arrives.
  'switchTopBar',
  'switchFlightModel',
  'switchKeyLayout',
  'toggleHelp',
] as const;

export type Action = (typeof ACTIONS)[number];

/** The state of every action for one frame. */
export interface ActionFrame {
  /** True while the action is held down. */
  held(action: Action): boolean;
  /** True only on the frame the action was first pressed. */
  pressed(action: Action): boolean;
}
