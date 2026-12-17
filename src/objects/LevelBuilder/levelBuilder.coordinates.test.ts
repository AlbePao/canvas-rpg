import { describe, expect, it } from 'vitest';
import '../../lib/Game';
import { parseGridCoordinates } from './levelBuilder.utils';

describe('parseGridCoordinates', () => {
  it.each([
    ['0,0', { x: 0, y: 0 }],
    ['12,-3', { x: 12, y: -3 }],
  ])('parses valid coordinates: %s', (value, expected) => {
    expect(parseGridCoordinates(value)).toEqual(expected);
  });

  it.each(['1,2,3', ',2', '1,', ' 1,2', '1.0,2', '0x1,2', '01,2', '-0,2'])(
    'rejects coordinates not accepted by the level schema: %s',
    (value) => {
      expect(() => parseGridCoordinates(value)).toThrow(TypeError);
    },
  );
});
