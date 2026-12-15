/**
 * The single input layer.
 *
 * It listens to the keyboard and to taps on the screen, and turns them into
 * actions. Once a frame, the game calls `poll()` and gets the state of every
 * action. Nothing else in the game listens to keys or touches.
 *
 * Taps: the title screen tells the input layer where its menu items are, with
 * `setTapZones`. A tap on a menu item picks it. A tap anywhere else is the
 * `nextTheme` action, the same as the T key.
 */
import { ACTIONS, type Action, type ActionFrame } from './actions';
import { BLOCKED_KEYS, KEY_LAYOUTS, type KeyLayoutName } from './keyLayouts';

/** A rectangle on the stage, in design pixels. */
export interface TapZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Something that can be tapped, and a way to turn a tap's position into design pixels. */
export interface PointerSurface {
  element: EventTarget;
  toDesign(clientX: number, clientY: number): { x: number; y: number };
}

/** Finds which zone a point falls in, or -1 for none. */
export function zoneAt(zones: readonly TapZone[], x: number, y: number): number {
  return zones.findIndex((z) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h);
}

export class InputLayer {
  layout: KeyLayoutName;
  readonly #heldKeys = new Set<string>();
  /** Keys pressed since the last poll, kept so a quick tap between frames is not lost. */
  readonly #tappedKeys = new Set<string>();
  #anyKey = false;
  #menuPick: number | null = null;
  #themeTap = false;
  #tapZones: readonly TapZone[] = [];
  readonly #target: Window;
  readonly #surface: PointerSurface | null;

  constructor(layout: KeyLayoutName, target: Window = window, surface: PointerSurface | null = null) {
    this.layout = layout;
    this.#target = target;
    this.#surface = surface;
    target.addEventListener('keydown', this.#onKeyDown);
    target.addEventListener('keyup', this.#onKeyUp);
    target.addEventListener('blur', this.#onBlur);
    surface?.element.addEventListener('pointerdown', this.#onPointerDown);
  }

  /** Where the menu items are this frame. An empty list means there is no menu on screen. */
  setTapZones(zones: readonly TapZone[]): void {
    this.#tapZones = zones;
  }

  /** The state of every action this frame. */
  poll(): ActionFrame {
    const keys = KEY_LAYOUTS[this.layout];
    const held = new Set<Action>();
    const pressed = new Set<Action>();
    for (const action of ACTIONS) {
      for (const code of keys[action] ?? []) {
        if (this.#heldKeys.has(code)) held.add(action);
        if (this.#tappedKeys.has(code)) pressed.add(action);
      }
    }
    if (this.#themeTap) pressed.add('nextTheme');
    const menuPick = this.#menuPick;
    const anyPressed = this.#anyKey || this.#themeTap || menuPick !== null;
    this.#tappedKeys.clear();
    this.#anyKey = false;
    this.#themeTap = false;
    this.#menuPick = null;
    return {
      held: (action) => held.has(action) || pressed.has(action),
      pressed: (action) => pressed.has(action),
      menuPick,
      anyPressed,
    };
  }

  dispose(): void {
    this.#target.removeEventListener('keydown', this.#onKeyDown);
    this.#target.removeEventListener('keyup', this.#onKeyUp);
    this.#target.removeEventListener('blur', this.#onBlur);
    this.#surface?.element.removeEventListener('pointerdown', this.#onPointerDown);
  }

  readonly #onKeyDown = (event: KeyboardEvent): void => {
    // Leave browser shortcuts, such as Ctrl+F, to the browser.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    // Stop the browser using game keys, such as Tab moving focus or Space scrolling.
    if (BLOCKED_KEYS.has(event.code)) event.preventDefault();
    if (!event.repeat) {
      this.#tappedKeys.add(event.code);
      this.#anyKey = true;
    }
    this.#heldKeys.add(event.code);
  };

  readonly #onKeyUp = (event: KeyboardEvent): void => {
    this.#heldKeys.delete(event.code);
  };

  /** When the window loses focus, key-up events are lost, so let go of everything. */
  readonly #onBlur = (): void => {
    this.#heldKeys.clear();
  };

  readonly #onPointerDown = (event: Event): void => {
    const pointer = event as PointerEvent;
    // Only the main button counts, so a right-click does not change the theme. A touch reports button 0.
    if (pointer.isPrimary === false || pointer.button !== 0 || !this.#surface) return;
    const { x, y } = this.#surface.toDesign(pointer.clientX, pointer.clientY);
    const zone = zoneAt(this.#tapZones, x, y);
    if (zone >= 0) this.#menuPick = zone;
    else this.#themeTap = true;
  };
}
