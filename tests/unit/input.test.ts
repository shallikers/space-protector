import { describe, expect, it } from 'vitest';
import { InputLayer } from '../../src/input/InputLayer';
import { Settings } from '../../src/game/settings';

/** A stand-in for the browser window: something that keys can be sent to. */
function fakeWindow(): { target: Window; key: (type: 'keydown' | 'keyup', code: string) => void } {
  const events = new EventTarget();
  return {
    // The input layer only listens for events, which an EventTarget provides.
    target: events as unknown as Window,
    key: (type, code) => {
      const event = new Event(type, { cancelable: true }) as Event & { code: string; repeat: boolean };
      Object.assign(event, { code, repeat: false });
      events.dispatchEvent(event);
    },
  };
}

describe('the input layer', () => {
  it('turns keys into actions with the Planetoid keys', () => {
    const { target, key } = fakeWindow();
    const input = new InputLayer('planetoid', target);
    key('keydown', 'KeyA');
    key('keydown', 'ShiftLeft');
    key('keydown', 'Space');
    const frame = input.poll();
    expect(frame.held('up')).toBe(true);
    expect(frame.held('thrust')).toBe(true);
    expect(frame.pressed('reverse')).toBe(true);
    // Pressed lasts one frame; held lasts until the key comes up.
    const next = input.poll();
    expect(next.pressed('reverse')).toBe(false);
    expect(next.held('up')).toBe(true);
  });

  it('turns the same keys into different actions with the arrow keys', () => {
    const { target, key } = fakeWindow();
    const input = new InputLayer('arrows', target);
    key('keydown', 'Space');
    key('keydown', 'ArrowLeft');
    const frame = input.poll();
    expect(frame.pressed('fire')).toBe(true);
    expect(frame.pressed('reverse')).toBe(false);
    expect(frame.held('left')).toBe(true);
  });

  it('keeps Tab as the smart bomb in both layouts', () => {
    for (const layout of ['planetoid', 'arrows'] as const) {
      const { target, key } = fakeWindow();
      const input = new InputLayer(layout, target);
      key('keydown', 'Tab');
      expect(input.poll().pressed('smartBomb')).toBe(true);
    }
  });

  it('does not lose a quick tap that starts and ends between two frames', () => {
    const { target, key } = fakeWindow();
    const input = new InputLayer('planetoid', target);
    key('keydown', 'KeyB');
    key('keyup', 'KeyB');
    expect(input.poll().pressed('switchTopBar')).toBe(true);
  });
});

describe('the settings', () => {
  it('reads choices from the address and signals each change', () => {
    const settings = Settings.fromQuery('?bar=panel&flight=classic&keys=arrows');
    expect(settings.values).toEqual({ topBar: 'panel', flightModel: 'classic', keyLayout: 'arrows' });
    const seen: string[] = [];
    settings.changed.connect((v) => seen.push(v.topBar));
    settings.switchTopBar();
    settings.switchTopBar();
    expect(seen).toEqual(['overlay', 'panel']);
  });
});
