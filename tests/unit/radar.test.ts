import { describe, expect, it } from 'vitest';
import { SeededRandom } from '../../src/core/random';
import { makeRidge } from '../../src/game/terrain';
import { RadarView } from '../../src/view/RadarView';

const WORLD = 160;
const SCREEN = 32;
const ridge = makeRidge(new SeededRandom(1), WORLD, { peaks: 10, peakMin: 2, peakMax: 4 });
const flat = (height: number): number => height;

describe('the radar', () => {
  it('shows the whole world, as tall as the view, with brackets exactly one screen wide', () => {
    const radar = new RadarView(WORLD, SCREEN, ridge, -5);
    radar.setView(14.9, flat);
    expect(radar.camera.right - radar.camera.left).toBe(WORLD);
    expect(radar.camera.top - radar.camera.bottom).toBeCloseTo(14.9, 6);
    expect(radar.bracketWidth).toBeCloseTo(SCREEN, 6);
  });

  it('reuses its drawing objects when the view changes, so nothing builds up', () => {
    const radar = new RadarView(WORLD, SCREEN, ridge, -5);
    radar.setView(14.9, flat);
    const objects: unknown[] = [];
    radar.scene.traverse((object) => objects.push(object));
    for (let i = 0; i < 20; i++) radar.setView(i % 2 ? 14.9 : 13.4, flat);
    const after: unknown[] = [];
    radar.scene.traverse((object) => after.push(object));
    expect(after.length).toBe(objects.length);
    after.forEach((object, i) => expect(object).toBe(objects[i]));
    radar.setView(13.4, flat);
    expect(radar.camera.top).toBeCloseTo(13.4, 6);
  });
});
