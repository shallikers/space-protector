import { describe, expect, it } from 'vitest';
import { CameraRig } from '../../src/game/CameraRig';
import { type PilotCommand, Ship } from '../../src/game/Ship';
import { tuning } from '../../src/tuning';

const WORLD = 160;
const SCREEN = 32;
const bounds = { minY: 2, maxY: 14 };
const idle: PilotCommand = { climb: 0, thrust: false, reverse: false, directionPressed: 0, directionHeld: 0 };

function run(ship: Ship, rig: CameraRig, seconds: number, command: Partial<PilotCommand>, model: 'planetoid' | 'classic'): void {
  for (let t = 0; t < seconds; t += 1 / 60) {
    ship.update(1 / 60, { ...idle, ...command }, model, bounds);
    rig.update(1 / 60, ship, model);
  }
}

describe('the Planetoid camera', () => {
  it('holds the ship a quarter of the way in from the back edge at cruising speed', () => {
    const ship = new Ship(50, 8, WORLD);
    const rig = new CameraRig(ship, SCREEN, WORLD);
    run(ship, rig, 2, {}, 'planetoid');
    expect(rig.shipScreenPosition(ship)).toBeCloseTo(tuning.camera.planetoidBackOffset, 3);
  });

  it('moves the ship towards the middle at top speed', () => {
    const ship = new Ship(50, 8, WORLD);
    const rig = new CameraRig(ship, SCREEN, WORLD);
    run(ship, rig, 4, { thrust: true }, 'planetoid');
    expect(rig.shipScreenPosition(ship)).toBeCloseTo(tuning.camera.planetoidTopSpeedOffset, 2);
  });

  it('sweeps the view across on reverse, so the ship ends a quarter in from the other side', () => {
    const ship = new Ship(50, 8, WORLD);
    const rig = new CameraRig(ship, SCREEN, WORLD);
    run(ship, rig, 2, {}, 'planetoid');
    run(ship, rig, 1 / 60, { reverse: true }, 'planetoid');
    run(ship, rig, 3, {}, 'planetoid');
    expect(rig.shipScreenPosition(ship)).toBeCloseTo(1 - tuning.camera.planetoidBackOffset, 3);
  });

  it('follows the ship across the join of the world without a jump, at top speed and through a reverse', () => {
    const ship = new Ship(WORLD - 10, 8, WORLD);
    const rig = new CameraRig(ship, SCREEN, WORLD);
    let previous = rig.shipScreenPosition(ship);
    const check = (): void => {
      const now = rig.shipScreenPosition(ship);
      expect(Math.abs(now - previous)).toBeLessThan(0.05);
      previous = now;
    };
    for (let i = 0; i < 120; i++) {
      run(ship, rig, 1 / 60, { thrust: true }, 'planetoid');
      check();
    }
    run(ship, rig, 1 / 60, { reverse: true }, 'planetoid');
    for (let i = 0; i < 300; i++) {
      run(ship, rig, 1 / 60, { thrust: true }, 'planetoid');
      check();
    }
  });
});

describe('the Classic camera', () => {
  it('only scrolls when the ship nears the edge of the screen', () => {
    const ship = new Ship(50, 8, WORLD);
    const rig = new CameraRig(ship, SCREEN, WORLD);
    const start = rig.x;
    run(ship, rig, 0.3, { directionPressed: 1, directionHeld: 1 }, 'classic');
    // The ship starts a quarter in, so a short burst does not move the view.
    expect(rig.x).toBe(start);
    run(ship, rig, 3, { directionHeld: 1 }, 'classic');
    expect(rig.x).not.toBe(start);
    expect(rig.shipScreenPosition(ship)).toBeCloseTo(1 - tuning.camera.classicEdgeMargin, 5);
  });

  it('follows the ship across the join of the world without a jump', () => {
    const ship = new Ship(WORLD - 5, 8, WORLD);
    const rig = new CameraRig(ship, SCREEN, WORLD);
    let previous = rig.shipScreenPosition(ship);
    for (let i = 0; i < 300; i++) {
      run(ship, rig, 1 / 60, { thrust: true }, 'classic');
      const now = rig.shipScreenPosition(ship);
      expect(Math.abs(now - previous)).toBeLessThan(0.05);
      previous = now;
    }
  });
});
