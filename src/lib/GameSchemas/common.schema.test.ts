import { describe, expect, it } from 'vitest';
import { PixelPositionSchema, SizeSchema, WallCoordSchema } from './common.schema';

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

describe('WallCoordSchema', () => {
  it.each(['0,0', '12,-3', '-9007199254740991,9007199254740991'])(
    'accepts canonical grid coordinates: %s',
    (coordinates) => {
      expect(WallCoordSchema.safeParse(coordinates).success).toBe(true);
    },
  );

  it.each([
    '01,2',
    '1,02',
    '-01,2',
    '-0,2',
    '1,-0',
    '9007199254740992,2',
    '1',
    'x,2',
    '1,2.5',
    '1.0,2',
    '0x1,2',
    ' 1,2',
    '1,2,3',
    ',2',
    '1,',
  ])('rejects ambiguous or unsafe grid coordinates: %s', (coordinates) => {
    expect(WallCoordSchema.safeParse(coordinates).success).toBe(false);
  });
});
