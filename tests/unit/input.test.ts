import { describe, expect, it } from 'vitest';
import { InputLayer, type PointerSurface, zoneAt } from '../../src/input/InputLayer';

/** A stand-in for the browser window: something that keys can be sent to. */
function fakeWindow(): { target: Window; key: (type: 'keydown' | 'keyup', code: string) => void } {
  const events = new EventTarget();
  return {
    // The input layer only listens for events, which an EventTarget provides.
    target: events as unknown as Window,
    key: (type, code) => {
      const event = new Event(type, { cancelable: true });
      Object.assign(event, { code, repeat: false });
      events.dispatchEvent(event);
    },
  };
}

/** A stand-in for the stage: taps arrive already in design pixels. */
function fakeSurface(): { surface: PointerSurface; tap: (x: number, y: number, button?: number) => void } {
  const element = new EventTarget();
  return {
    surface: { element, toDesign: (x, y) => ({ x, y }) },
    tap: (x, y, button = 0) => {
      const event = new Event('pointerdown');
      Object.assign(event, { clientX: x, clientY: y, isPrimary: true, button });
      element.dispatchEvent(event);
    },
  };
}

describe('the input layer', () => {
  it('turns keys into actions with the Planetoid keys', () => {
    const w = fakeWindow();
    const input = new InputLayer('planetoid', w.target);
    w.key('keydown', 'KeyA');
    w.key('keydown', 'Enter');
    const f = input.poll();
    expect(f.held('up')).toBe(true);
    expect(f.pressed('fire')).toBe(true);
    expect(f.pressed('menuSelect')).toBe(true);
    expect(f.anyPressed).toBe(true);
    const next = input.poll();
    expect(next.held('up')).toBe(true);
    expect(next.pressed('fire')).toBe(false);
  });

  it('uses the arrow keys when that layout is chosen', () => {
    const w = fakeWindow();
    const input = new InputLayer('arrows', w.target);
    w.key('keydown', 'Space');
    expect(input.poll().pressed('fire')).toBe(true);
    input.layout = 'planetoid';
    w.key('keyup', 'Space');
    w.key('keydown', 'Space');
    expect(input.poll().pressed('reverse')).toBe(true);
  });

  it('lets A and Z climb and dive with the arrow keys', () => {
    const w = fakeWindow();
    const input = new InputLayer('arrows', w.target);
    w.key('keydown', 'KeyA');
    expect(input.poll().held('up')).toBe(true);
    w.key('keyup', 'KeyA');
    w.key('keydown', 'KeyZ');
    const f = input.poll();
    expect(f.held('up')).toBe(false);
    expect(f.held('down')).toBe(true);
  });

  it('lets the left and right arrows turn the ship with the Planetoid keys', () => {
    const w = fakeWindow();
    const input = new InputLayer('planetoid', w.target);
    w.key('keydown', 'ArrowLeft');
    expect(input.poll().pressed('left')).toBe(true);
    w.key('keyup', 'ArrowLeft');
    w.key('keydown', 'ArrowRight');
    expect(input.poll().pressed('right')).toBe(true);
  });

  it('makes T the next theme action', () => {
    const w = fakeWindow();
    const input = new InputLayer('planetoid', w.target);
    w.key('keydown', 'KeyT');
    expect(input.poll().pressed('nextTheme')).toBe(true);
  });

  it('turns a tap on a menu item into a pick of that item', () => {
    const w = fakeWindow();
    const s = fakeSurface();
    const input = new InputLayer('planetoid', w.target, s.surface);
    input.setTapZones([{ x: 100, y: 100, w: 200, h: 40 }, { x: 100, y: 140, w: 200, h: 40 }]);
    s.tap(150, 150);
    const f = input.poll();
    expect(f.menuPick).toBe(1);
    expect(f.pressed('nextTheme')).toBe(false);
    expect(f.anyPressed).toBe(true);
    expect(input.poll().menuPick).toBeNull();
  });

  it('turns a tap anywhere else into the next theme action', () => {
    const w = fakeWindow();
    const s = fakeSurface();
    const input = new InputLayer('planetoid', w.target, s.surface);
    input.setTapZones([{ x: 100, y: 100, w: 200, h: 40 }]);
    s.tap(20, 20);
    const f = input.poll();
    expect(f.menuPick).toBeNull();
    expect(f.pressed('nextTheme')).toBe(true);
    input.setTapZones([]);
    s.tap(150, 110);
    expect(input.poll().pressed('nextTheme')).toBe(true);
  });

  it('ignores clicks with any button but the main one', () => {
    const w = fakeWindow();
    const s = fakeSurface();
    const input = new InputLayer('planetoid', w.target, s.surface);
    s.tap(20, 20, 2);
    expect(input.poll().pressed('nextTheme')).toBe(false);
  });

  it('finds the zone a point falls in', () => {
    const zones = [{ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 0, w: 10, h: 10 }];
    expect(zoneAt(zones, 5, 5)).toBe(0);
    expect(zoneAt(zones, 25, 5)).toBe(1);
    expect(zoneAt(zones, 15, 5)).toBe(-1);
  });
});
