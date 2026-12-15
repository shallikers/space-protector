import { describe, expect, it } from 'vitest';
import { nearestImage, wrap, wrappedDelta } from '../../src/core/wrap';

describe('the wrapping world', () => {
  it('brings positions past either end back into the world', () => {
    expect(wrap(165, 160)).toBe(5);
    expect(wrap(-5, 160)).toBe(155);
    expect(wrap(160, 160)).toBe(0);
  });

  it('draws an object at its copy nearest the camera, so nothing pops at the join', () => {
    // Camera just past the join, object just before it: draw the object just behind the camera.
    expect(nearestImage(158, 2, 160)).toBe(-2);
    expect(nearestImage(2, 158, 160)).toBe(162);
    expect(nearestImage(50, 60, 160)).toBe(50);
  });

  it('measures the short way round the world', () => {
    expect(wrappedDelta(158, 2, 160)).toBe(4);
    expect(wrappedDelta(2, 158, 160)).toBe(-4);
  });
});
