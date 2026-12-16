import { describe, expect, it } from 'vitest';
import { CameraRig } from '../../src/game/CameraRig';
import { pilotCommand, Ship } from '../../src/game/Ship';
import { VW, World, rel } from '../../src/game/world';
import { tuning } from '../../src/tuning';
import { frame } from './helpers';

const fly = (ship: Ship, seconds: number, command: Parameters<Ship['update']>[1], model: 'planetoid' | 'classic'): void => {
  for (let t = 0; t < seconds; t += 1 / 60) ship.update(1 / 60, command, model);
};

describe('the ship', () => {
  it('never drops below cruise speed in the Planetoid model', () => {
    const ship = new Ship();
    ship.reset('planetoid');
    fly(ship, 1, { climb: 0, thrust: true, reverse: false }, 'planetoid');
    expect(ship.speed).toBeGreaterThan(tuning.ship.cruise);
    fly(ship, 5, { climb: 0, thrust: false, reverse: false }, 'planetoid');
    expect(ship.speed).toBe(tuning.ship.cruise);
  });

  it('comes to a stop in the classic model', () => {
    const ship = new Ship();
    ship.reset('classic');
    expect(ship.speed).toBe(0);
    fly(ship, 1, { climb: 0, thrust: true, reverse: false }, 'classic');
    expect(ship.speed).toBeGreaterThan(0);
    fly(ship, 5, null, 'classic');
    expect(ship.speed).toBe(0);
  });

  it('turns round and keeps part of its speed', () => {
    const ship = new Ship();
    ship.reset('planetoid');
    fly(ship, 2, { climb: 0, thrust: true, reverse: false }, 'planetoid');
    const before = ship.speed;
    ship.update(1 / 60, { climb: 0, thrust: false, reverse: true }, 'planetoid');
    expect(ship.facing).toBe(-1);
    expect(ship.speed).toBeLessThan(before);
    expect(ship.speed).toBeGreaterThanOrEqual(tuning.ship.cruise);
    fly(ship, 1, null, 'planetoid');
    expect(ship.yaw).toBeCloseTo(Math.PI);
  });

  it('stays between the ground and the top of the view', () => {
    const ship = new Ship();
    ship.reset('planetoid');
    fly(ship, 5, { climb: -1, thrust: false, reverse: false }, 'planetoid');
    const low = ship.y;
    fly(ship, 10, { climb: 1, thrust: false, reverse: false }, 'planetoid');
    expect(ship.y).toBeGreaterThan(low);
    expect(ship.y).toBe(tuning.view.height / 2 - tuning.ship.topGap);
  });

  it('reverses when the pilot presses the way behind it', () => {
    const c = pilotCommand(frame({ pressed: ['left'] }), 1, 'arrows');
    expect(c.reverse).toBe(true);
    const ahead = pilotCommand(frame({ held: ['right'] }), 1, 'arrows');
    expect(ahead).toEqual({ climb: 0, thrust: true, reverse: false });
    expect(pilotCommand(frame({ held: ['up', 'thrust'] }), 1, 'planetoid')).toEqual({ climb: 1, thrust: true, reverse: false });
    // With the Planetoid keys, the way the ship faces turns it but does not thrust.
    expect(pilotCommand(frame({ held: ['right'] }), 1, 'planetoid').thrust).toBe(false);
  });
});

describe('the camera', () => {
  it('holds the ship well back at cruise, and further forward at top speed, in the Planetoid model', () => {
    const world = new World();
    const ship = new Ship();
    ship.reset('planetoid');
    const cam = new CameraRig(ship, world);
    cam.snap();
    expect(cam.shipScreenPosition()).toBeCloseTo(tuning.camera.backAtCruise);
    fly(ship, 3, { climb: 0, thrust: true, reverse: false }, 'planetoid');
    for (let i = 0; i < 300; i++) cam.update(1 / 60, 'planetoid');
    expect(cam.shipScreenPosition()).toBeCloseTo(tuning.camera.backAtMax, 2);
  });

  it('only scrolls when the ship nears the edge in the classic model', () => {
    const world = new World();
    const ship = new Ship();
    ship.reset('classic');
    const cam = new CameraRig(ship, world);
    world.camX = ship.x;
    const start = world.camX;
    ship.x += 100;
    cam.update(1 / 60, 'classic');
    expect(world.camX).toBe(start);
    ship.x += VW;
    cam.update(1 / 60, 'classic');
    expect(rel(ship.x, world.camX)).toBeCloseTo(VW / 2 - tuning.classic.edge);
  });
});
