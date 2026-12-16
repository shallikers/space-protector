import { describe, expect, it } from 'vitest';
import { isTestMode, testHooksAllowed } from '../../src/game/testMode';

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

describe('the browser test hooks', () => {
  it('never exist in the published build, even with ?test', () => {
    expect(testHooksAllowed('?test', false, 'production')).toBe(false);
  });

  it('exist with ?test on the dev server and in the light gate build', () => {
    expect(testHooksAllowed('?test', true, 'development')).toBe(true);
    expect(testHooksAllowed('?test', false, 'lightgate')).toBe(true);
    expect(testHooksAllowed('', false, 'lightgate')).toBe(false);
  });
});
