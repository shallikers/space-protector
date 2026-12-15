import { describe, expect, it } from 'vitest';
import { type PilotCommand, Ship } from '../../src/game/Ship';
import { tuning } from '../../src/tuning';

const WORLD = 160;
const bounds = { minY: 2, maxY: 14 };
const idle: PilotCommand = { climb: 0, thrust: false, reverse: false, directionPressed: 0, directionHeld: 0 };

function fly(ship: Ship, seconds: number, command: Partial<PilotCommand>, model: 'planetoid' | 'classic'): void {
  for (let t = 0; t < seconds; t += 1 / 60) ship.update(1 / 60, { ...idle, ...command }, model, bounds);
}

describe('the ship', () => {
  it('drifts forward slowly with no thrust in the Planetoid flight model', () => {
    const ship = new Ship(50, 8, WORLD);
    fly(ship, 2, {}, 'planetoid');
    expect(ship.vx).toBeCloseTo(tuning.ship.cruiseSpeed, 5);
    expect(ship.x).toBeGreaterThan(50);
  });

  it('stays still with no thrust in the Classic flight model', () => {
    const ship = new Ship(50, 8, WORLD);
    fly(ship, 2, {}, 'classic');
    expect(ship.vx).toBe(0);
    expect(ship.x).toBe(50);
  });

  it('builds speed gradually under thrust, up to top speed', () => {
    const ship = new Ship(50, 8, WORLD);
    fly(ship, 0.25, { thrust: true }, 'classic');
    expect(ship.vx).toBeGreaterThan(0);
    expect(ship.vx).toBeLessThan(tuning.ship.topSpeed);
    fly(ship, 3, { thrust: true }, 'classic');
    expect(ship.vx).toBeCloseTo(tuning.ship.topSpeed, 5);
  });

  it('thrusts when the direction it faces is held, as with the arrow keys', () => {
    const ship = new Ship(50, 8, WORLD);
    fly(ship, 1, { directionHeld: 1 }, 'classic');
    expect(ship.thrusting).toBe(true);
    expect(ship.vx).toBeGreaterThan(0);
  });

  it('reverses on the reverse action, or on pressing the direction behind it', () => {
    const ship = new Ship(50, 8, WORLD);
    ship.update(1 / 60, { ...idle, reverse: true }, 'planetoid', bounds);
    expect(ship.facing).toBe(-1);
    ship.update(1 / 60, { ...idle, directionPressed: 1 }, 'planetoid', bounds);
    expect(ship.facing).toBe(1);
  });

  it('turns round when reverse and the direction behind it come in the same frame', () => {
    const ship = new Ship(50, 8, WORLD);
    ship.update(1 / 60, { ...idle, reverse: true, directionPressed: -1 }, 'planetoid', bounds);
    expect(ship.facing).toBe(-1);
  });

  it('barrel rolls round over the roll time, and can roll back from mid-roll', () => {
    const ship = new Ship(50, 8, WORLD);
    ship.update(1 / 60, { ...idle, reverse: true }, 'planetoid', bounds);
    fly(ship, tuning.ship.rollTime / 2, {}, 'planetoid');
    const midRoll = ship.turn;
    expect(midRoll).toBeGreaterThan(0.3);
    expect(midRoll).toBeLessThan(0.7);
    ship.update(1 / 60, { ...idle, reverse: true }, 'planetoid', bounds);
    fly(ship, tuning.ship.rollTime, {}, 'planetoid');
    expect(ship.turn).toBe(0);
  });

  it('wraps round the world', () => {
    const ship = new Ship(WORLD - 1, 8, WORLD);
    fly(ship, 0.6, { thrust: true }, 'classic');
    expect(ship.x).toBeGreaterThanOrEqual(0);
    expect(ship.x).toBeLessThan(20);
  });

  it('stays between the ground and the top of the view, and banks while climbing', () => {
    const ship = new Ship(50, 8, WORLD);
    fly(ship, 0.3, { climb: 1 }, 'classic');
    expect(ship.bank).toBeGreaterThan(0);
    fly(ship, 3, { climb: 1 }, 'classic');
    expect(ship.y).toBe(bounds.maxY);
    fly(ship, 1, {}, 'classic');
    expect(Math.abs(ship.bank)).toBeLessThan(0.01);
    fly(ship, 3, { climb: -1 }, 'classic');
    expect(ship.y).toBe(bounds.minY);
  });
});
