import { describe, expect, it } from 'vitest';
import { computeLayout, STAGE_HEIGHT, STAGE_WIDTH } from '../../src/screen/layout';
import { tuning } from '../../src/tuning';

const styles = ['overlay', 'panel'] as const;

describe('the screen layout', () => {
  it.each(styles)('keeps the radar in proportion with the windscreen (%s top bar)', (style) => {
    const layout = computeLayout(style);
    // The radar shows five screens side by side, each the windscreen's shape.
    const bracketWidth = layout.radar.w / tuning.world.screens;
    expect(bracketWidth / layout.radar.h).toBeCloseTo(layout.windscreen.w / layout.windscreen.h, 6);
  });

  it.each(styles)('fits every window inside the 16:9 stage without overlaps (%s top bar)', (style) => {
    const l = computeLayout(style);
    for (const r of [l.windscreen, l.console, l.shipsBox, l.radarBox, l.bombsBox, l.radar]) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.w).toBeLessThanOrEqual(STAGE_WIDTH);
      expect(r.y + r.h).toBeLessThanOrEqual(STAGE_HEIGHT);
    }
    expect(l.windscreen.y + l.windscreen.h).toBeLessThan(l.console.y);
    expect(l.shipsBox.x + l.shipsBox.w).toBeLessThan(l.radarBox.x);
    expect(l.radarBox.x + l.radarBox.w).toBeLessThan(l.bombsBox.x);
    if (l.scoreStrip) expect(l.scoreStrip.y + l.scoreStrip.h).toBeLessThan(l.windscreen.y);
  });

  it('gives the scores their own strip only in the panel style, which makes the windscreen wider in shape', () => {
    const overlay = computeLayout('overlay');
    const panel = computeLayout('panel');
    expect(overlay.scoreStrip).toBeNull();
    expect(panel.scoreStrip).not.toBeNull();
    expect(panel.windscreen.h).toBeLessThan(overlay.windscreen.h);
    expect(panel.viewAspect).toBeGreaterThan(overlay.viewAspect);
    // A wider view means a wider radar, for the same world.
    expect(panel.radar.w / panel.radar.h).toBeGreaterThan(overlay.radar.w / overlay.radar.h);
  });
});
