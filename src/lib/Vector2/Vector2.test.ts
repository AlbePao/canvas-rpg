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

    expect(vector.matches({ x: 16, y: 32 })).toBe(true);
    expect(vector.matches({ x: 32, y: 16 })).toBe(false);
  });
});
