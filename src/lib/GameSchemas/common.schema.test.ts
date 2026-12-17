import { describe, expect, it } from 'vitest';
import { PixelPositionSchema, SizeSchema } from './common.schema';

describe('SizeSchema', () => {
  it('accepts objects with positive numeric x and y coordinates', () => {
    expect(SizeSchema.parse({ x: 1.5, y: 2 })).toEqual({ x: 1.5, y: 2 });
  });

  it.each([{ x: 0, y: 1 }, { x: -1, y: 1 }, { x: 1, y: '2' }, { x: 1 }, { x: 1, y: 2, z: 3 }])(
    'rejects invalid coordinates: %o',
    (position) => {
      expect(SizeSchema.safeParse(position).success).toBe(false);
    },
  );
});

it('allows negative and zero pixel positions', () => {
  expect(PixelPositionSchema.parse({ x: -8, y: 0 })).toEqual({ x: -8, y: 0 });
});
