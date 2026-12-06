import {getCargoCenterOfGravity} from '../../src/utils/cargoUtils';

describe('getCargoCenterOfGravity', () => {
  it('tracks half the length when there is no manual CG', () => {
    expect(getCargoCenterOfGravity(100)).toBe(50);
    expect(getCargoCenterOfGravity(63.5)).toBe(31.75);
  });

  it('preserves a manual CG, including zero, and clamps it to the item', () => {
    expect(getCargoCenterOfGravity(100, 42)).toBe(42);
    expect(getCargoCenterOfGravity(60, 42)).toBe(42);
    expect(getCargoCenterOfGravity(30, 42)).toBe(30);
    expect(getCargoCenterOfGravity(100, 0)).toBe(0);
  });
});
