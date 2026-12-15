/**
 * A typed signal, in the role of a Godot signal.
 *
 * An object owns a signal and emits it when something happens. Other objects
 * connect to it, without the owner knowing who is listening.
 */
export class Signal<T> {
  readonly #listeners = new Set<(value: T) => void>();

  /** Listen for the signal. Returns a function that disconnects again. */
  connect(listener: (value: T) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  emit(value: T): void {
    for (const listener of this.#listeners) listener(value);
  }
}
