import { describe, expect, it } from 'vitest';
import { IncrementalRegistry } from './IncrementalRegistry';

describe('IncrementalRegistry', () => {
  it('merges loads, replaces existing keys, and deletes entries', () => {
    const registry = new IncrementalRegistry<number>('Numbers');
    registry.load({ first: 1, second: 2 });
    registry.load(
      new Map([
        ['first', 3],
        ['third', 0],
      ]),
    );

    expect(registry.get('first')).toBe(3);
    expect(registry.get('third')).toBe(0);
    expect(registry.keys()).toEqual(['first', 'second', 'third']);
    expect(registry.delete('second')).toBe(true);
    expect(registry.has('second')).toBe(false);
    expect(registry.getOptional('second')).toBeNull();
    expect(registry.delete('missing')).toBe(false);
  });
});
