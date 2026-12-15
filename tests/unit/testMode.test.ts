import { describe, expect, it } from 'vitest';
import { isTestMode } from '../../src/game/testMode';

describe('test mode', () => {
  it('is off in the published game', () => {
    expect(isTestMode('', false)).toBe(false);
    expect(isTestMode('?flight=classic', false)).toBe(false);
  });

  it('is on with ?test in the address, or on the dev server', () => {
    expect(isTestMode('?test', false)).toBe(true);
    expect(isTestMode('?flight=classic&test=1', false)).toBe(true);
    expect(isTestMode('', true)).toBe(true);
  });
});
