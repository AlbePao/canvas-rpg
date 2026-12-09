import { describe, expect, it } from 'vitest';
import { Vector2 } from './Vector2';

describe('Vector2', () => {
  it('duplicates its coordinates into an independent vector', () => {
    const vector = new Vector2(16, 32);
    const duplicate = vector.duplicate();
    duplicate.x = 0;

    expect(vector).toMatchObject({ x: 16, y: 32 });
    expect(duplicate).toMatchObject({ x: 0, y: 32 });
  });

  it('matches a tile coordinate pair', () => {
    const vector = new Vector2(16, 32);

    expect(vector.matches([16, 32])).toBe(true);
    expect(vector.matches([32, 16])).toBe(false);
  });

  it.each([
    ['left', [0, 32]],
    ['right', [32, 32]],
    ['up', [16, 16]],
    ['down', [16, 48]],
  ] as const)('calculates the %s neighbor', (direction, expected) => {
    expect(new Vector2(16, 32).toNeighborCoords(direction)).toEqual(expected);
  });
});
