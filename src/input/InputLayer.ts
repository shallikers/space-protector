/**
 * The single input layer.
 *
 * It listens to the keyboard, and turns key presses into actions using the
 * chosen key layout. Once a frame, the game calls `poll()` and gets the state
 * of every action. Nothing else in the game listens to keys.
 */
import { ACTIONS, type Action, type ActionFrame } from './actions';
import { KEY_LAYOUTS, type KeyLayoutName } from './keyLayouts';

export class InputLayer {
  #layout: KeyLayoutName;
  readonly #heldKeys = new Set<string>();
  /** Keys pressed since the last poll, kept so a quick tap between frames is not lost. */
  readonly #tappedKeys = new Set<string>();
  readonly #target: Window;

  constructor(layout: KeyLayoutName, target: Window = window) {
    this.#layout = layout;
    this.#target = target;
    target.addEventListener('keydown', this.#onKeyDown);
    target.addEventListener('keyup', this.#onKeyUp);
    target.addEventListener('blur', this.#onBlur);
  }

  get layout(): KeyLayoutName {
    return this.#layout;
  }

  set layout(layout: KeyLayoutName) {
    this.#layout = layout;
  }

  /** The state of every action this frame. */
  poll(): ActionFrame {
    const keys = KEY_LAYOUTS[this.#layout];
    const held = new Set<Action>();
    const pressed = new Set<Action>();
    for (const action of ACTIONS) {
      for (const code of keys[action] ?? []) {
        if (this.#heldKeys.has(code)) held.add(action);
        if (this.#tappedKeys.has(code)) pressed.add(action);
      }
    }
    this.#tappedKeys.clear();
    return {
      held: (action) => held.has(action) || pressed.has(action),
      pressed: (action) => pressed.has(action),
    };
  }

  dispose(): void {
    this.#target.removeEventListener('keydown', this.#onKeyDown);
    this.#target.removeEventListener('keyup', this.#onKeyUp);
    this.#target.removeEventListener('blur', this.#onBlur);
  }

  #isMapped(code: string): boolean {
    return Object.values(KEY_LAYOUTS[this.#layout]).some((codes) => codes?.includes(code));
  }

  readonly #onKeyDown = (event: KeyboardEvent): void => {
    // Leave browser shortcuts, such as Ctrl+F, to the browser.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (!this.#isMapped(event.code)) return;
    // Stop the browser using game keys, such as Tab moving focus or Space scrolling.
    event.preventDefault();
    if (!event.repeat) this.#tappedKeys.add(event.code);
    this.#heldKeys.add(event.code);
  };

  readonly #onKeyUp = (event: KeyboardEvent): void => {
    this.#heldKeys.delete(event.code);
  };

  /** When the window loses focus, key-up events are lost, so let go of everything. */
  readonly #onBlur = (): void => {
    this.#heldKeys.clear();
  };
}
