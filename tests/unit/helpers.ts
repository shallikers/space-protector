import type { Action, ActionFrame } from '../../src/input/actions';

/** A frame of actions for tests: the actions held, those pressed this frame, and a menu tap. */
export function frame(options: { held?: Action[]; pressed?: Action[]; menuPick?: number | null } = {}): ActionFrame {
  const held = new Set(options.held ?? []);
  const pressed = new Set(options.pressed ?? []);
  const menuPick = options.menuPick ?? null;
  return {
    held: (a) => held.has(a) || pressed.has(a),
    pressed: (a) => pressed.has(a),
    menuPick,
    anyPressed: pressed.size > 0 || menuPick !== null,
  };
}

/** A seeded random number source, so tests always see the same numbers. */
export function seeded(seed = 1): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** An in-memory stand-in for local storage. */
export function memoryStore(): { getItem(k: string): string | null; setItem(k: string, v: string): void; data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}
