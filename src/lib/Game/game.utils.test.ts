import { describe, expect, it } from 'vitest';
import {
  checkDuplicateIds,
  gridUnitsToPixels,
  isUnsafeObjectKey,
  neighborCell,
  objectKeys,
  pixelsToContainingCell,
  pixelsToGridCellExact,
  pixelsToGridUnits,
  safeJsonParse,
} from './game.utils';

describe('game utilities', () => {
  it('converts grid units to pixels and back', () => {
    expect(gridUnitsToPixels(3)).toBe(48);
    expect(pixelsToGridUnits(48)).toBe(3);
  });

  it('distinguishes aligned cells from positions inside negative cells', () => {
    expect(pixelsToGridCellExact({ x: -32, y: 48 })).toEqual({ x: -2, y: 3 });
    expect(pixelsToContainingCell({ x: -1, y: 17 })).toEqual({ x: -1, y: 1 });
    expect(() => pixelsToGridCellExact({ x: -1, y: 17 })).toThrow(RangeError);
  });

  it.each([
    ['left', { x: -2, y: 2 }],
    ['right', { x: 0, y: 2 }],
    ['up', { x: -1, y: 1 }],
    ['down', { x: -1, y: 3 }],
  ] as const)('finds the %s cell', (direction, expected) => {
    expect(neighborCell({ x: -1, y: 2 }, direction)).toEqual(expected);
  });

  it('returns the own keys of a record', () => {
    expect(objectKeys({ first: 1, second: 2 })).toEqual(['first', 'second']);
  });

  it('detects only repeated object ids', () => {
    expect(checkDuplicateIds([])).toBe(false);
    expect(checkDuplicateIds([{ id: 'one' }, { id: 'two' }])).toBe(false);
    expect(checkDuplicateIds([{ id: 'one' }, { id: 'one' }])).toBe(true);
  });

  it('identifies unsafe object keys and removes them when parsing JSON', () => {
    const parsed = safeJsonParse<{ safe: number; nested: Record<string, unknown> }>(
      '{"__proto__":{"polluted":true},"constructor":"unsafe","safe":1,"nested":{"prototype":"unsafe","safe":2}}',
    );

    expect(isUnsafeObjectKey('__proto__')).toBe(true);
    expect(isUnsafeObjectKey('constructor')).toBe(true);
    expect(isUnsafeObjectKey('prototype')).toBe(true);
    expect(isUnsafeObjectKey('safe')).toBe(false);
    expect(parsed).toEqual({ safe: 1, nested: { safe: 2 } });
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
  });

  it('preserves JSON syntax errors', () => {
    expect(() => safeJsonParse('not json')).toThrow(SyntaxError);
  });
});
