/**
 * The player's choices: the flight model and the key layout.
 *
 * They are set from the title menu and remembered in the browser between visits.
 * They can also be set in the address, for example `?flight=classic&keys=arrows`,
 * which wins over what was remembered.
 */
import { Signal } from '../core/signal';
import type { KeyLayoutName } from '../input/keyLayouts';

export type FlightModelName = 'planetoid' | 'classic';

export interface SettingsValues {
  flightModel: FlightModelName;
  keyLayout: KeyLayoutName;
}

/** The flight model's name as the menu shows it. */
export const FLIGHT_MODEL_LABELS: Readonly<Record<FlightModelName, string>> = {
  planetoid: 'PLANETOID',
  classic: 'CLASSIC',
};

/** Somewhere to remember the settings: the browser's local storage, or a stand-in in tests. */
export interface SettingsStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const STORE_KEY = 'space-protector-settings';
const DEFAULTS: SettingsValues = { flightModel: 'planetoid', keyLayout: 'planetoid' };

export class Settings {
  readonly changed = new Signal<SettingsValues>();
  #values: SettingsValues;
  readonly #store: SettingsStore | null;

  constructor(values: SettingsValues = DEFAULTS, store: SettingsStore | null = null) {
    this.#values = { ...values };
    this.#store = store;
  }

  /** Reads the remembered choices, then any given in the address. */
  static load(query: string, store: SettingsStore | null): Settings {
    let values = { ...DEFAULTS };
    try {
      const saved = JSON.parse(store?.getItem(STORE_KEY) ?? '{}') as Partial<Record<keyof SettingsValues, unknown>>;
      if (saved.flightModel === 'planetoid' || saved.flightModel === 'classic') values.flightModel = saved.flightModel;
      if (saved.keyLayout === 'planetoid' || saved.keyLayout === 'arrows') values.keyLayout = saved.keyLayout;
    } catch {
      // A damaged or blocked store: keep the defaults.
    }
    const params = new URLSearchParams(query);
    const flight = params.get('flight');
    const keys = params.get('keys');
    if (flight === 'planetoid' || flight === 'classic') values = { ...values, flightModel: flight };
    if (keys === 'planetoid' || keys === 'arrows') values = { ...values, keyLayout: keys };
    return new Settings(values, store);
  }

  get values(): Readonly<SettingsValues> {
    return this.#values;
  }

  set<K extends keyof SettingsValues>(key: K, value: SettingsValues[K]): void {
    if (this.#values[key] === value) return;
    this.#values = { ...this.#values, [key]: value };
    try {
      this.#store?.setItem(STORE_KEY, JSON.stringify(this.#values));
    } catch {
      // Private browsing can refuse storage. The choice still holds for this visit.
    }
    this.changed.emit(this.#values);
  }

  switchFlightModel(): void {
    this.set('flightModel', this.#values.flightModel === 'planetoid' ? 'classic' : 'planetoid');
  }

  switchKeyLayout(): void {
    this.set('keyLayout', this.#values.keyLayout === 'planetoid' ? 'arrows' : 'planetoid');
  }
}
