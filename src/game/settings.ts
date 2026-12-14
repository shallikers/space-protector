/**
 * The player's choices that change how the screen works.
 *
 * Until the options menu arrives, the demo switches these with keys.
 * They can also be set in the address, for example `?bar=panel&flight=classic&keys=arrows`.
 */
import { Signal } from '../core/signal';
import type { KeyLayoutName } from '../input/keyLayouts';

/** Where the scores sit: laid over the windscreen, or in their own panel strip above it. */
export type TopBarStyle = 'overlay' | 'panel';
export type FlightModelName = 'planetoid' | 'classic';

export interface SettingsValues {
  topBar: TopBarStyle;
  flightModel: FlightModelName;
  keyLayout: KeyLayoutName;
}

export const TOP_BAR_LABELS: Readonly<Record<TopBarStyle, string>> = {
  overlay: 'Scores over the windscreen',
  panel: 'Scores in a panel strip',
};

export const FLIGHT_MODEL_LABELS: Readonly<Record<FlightModelName, string>> = {
  planetoid: 'Planetoid',
  classic: 'Classic',
};

export class Settings {
  readonly changed = new Signal<SettingsValues>();
  #values: SettingsValues;

  constructor(values: SettingsValues) {
    this.#values = { ...values };
  }

  /** Reads any choices given in the address, falling back to the defaults. */
  static fromQuery(query: string): Settings {
    const params = new URLSearchParams(query);
    return new Settings({
      topBar: params.get('bar') === 'panel' ? 'panel' : 'overlay',
      flightModel: params.get('flight') === 'classic' ? 'classic' : 'planetoid',
      keyLayout: params.get('keys') === 'arrows' ? 'arrows' : 'planetoid',
    });
  }

  get values(): Readonly<SettingsValues> {
    return this.#values;
  }

  set<K extends keyof SettingsValues>(key: K, value: SettingsValues[K]): void {
    if (this.#values[key] === value) return;
    this.#values = { ...this.#values, [key]: value };
    this.changed.emit(this.#values);
  }

  switchTopBar(): void {
    this.set('topBar', this.#values.topBar === 'overlay' ? 'panel' : 'overlay');
  }

  switchFlightModel(): void {
    this.set('flightModel', this.#values.flightModel === 'planetoid' ? 'classic' : 'planetoid');
  }

  switchKeyLayout(): void {
    this.set('keyLayout', this.#values.keyLayout === 'planetoid' ? 'arrows' : 'planetoid');
  }
}
