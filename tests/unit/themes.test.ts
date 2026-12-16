import { describe, expect, it } from 'vitest';
import { DISTRICTS } from '../../src/backdrop/districts';
import { LINEUP, nextTheme, THEMES, themeForLevel } from '../../src/themes/themes';
import { RAD_H, RAD_W } from '../../src/hud/layout';
import { VH, VW } from '../../src/game/world';

describe('the themes', () => {
  it('are the seven of the agreed line-up, in order', () => {
    expect(LINEUP).toEqual(['valley', 'ocean', 'glass', 'blade', 'harbour', 'dredd', 'tokyo']);
    expect(LINEUP.map((id) => THEMES[id].name)).toEqual(['Green Valley', 'Alien Ocean', 'City of Glass', 'Rain City', 'Neon Harbour', 'Mega-City', 'Neo-Tokyo']);
  });

  it('move along the line-up every three levels, and start again after the last', () => {
    expect([1, 2, 3].map((l) => themeForLevel(l, 3))).toEqual(['valley', 'valley', 'valley']);
    expect(themeForLevel(4, 3)).toBe('ocean');
    expect(themeForLevel(19, 3)).toBe('tokyo');
    expect(themeForLevel(22, 3)).toBe('valley');
  });

  it('step to the next theme, wrapping round', () => {
    expect(nextTheme('valley')).toBe('ocean');
    expect(nextTheme('tokyo')).toBe('valley');
  });

  it('each give the men two colours, five districts and a sky', () => {
    for (const id of LINEUP) {
      const t = THEMES[id];
      expect(t.men).toHaveLength(2);
      expect(DISTRICTS[id]).toHaveLength(5);
      expect(t.sky).toHaveLength(3);
      if (t.middleKind === 'sea') expect(t.sea).toBeDefined();
      if (t.middleKind === 'strip') expect(t.middleStrip).toBeDefined();
    }
  });

  it('keep the rain to Rain City', () => {
    expect(LINEUP.filter((id) => THEMES[id].rain > 0)).toEqual(['blade']);
  });
});

describe('the radar', () => {
  it('is the same shape as the whole world', () => {
    expect(RAD_W / RAD_H).toBeCloseTo((5 * VW) / VH, 1);
  });
});
