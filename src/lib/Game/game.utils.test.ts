import { describe, expect, it } from 'vitest';
import {
  checkDuplicateIds,
  fromGridSize,
  isUnsafeObjectKey,
  objectKeys,
  safeJsonParse,
  toGridSize,
} from './game.utils';

describe('game utilities', () => {
  it('converts grid units to pixels and back', () => {
    expect(toGridSize(3)).toBe(48);
    expect(fromGridSize(48)).toBe(3);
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
