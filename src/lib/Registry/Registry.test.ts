import { describe, expect, expectTypeOf, it } from 'vitest';
import { IncrementalRegistry } from '../IncrementalRegistry';
import { Registry } from './Registry';
import type { ReadonlyRegistry } from './registry.types';

describe('Registry', () => {
  it('loads a copy once and preserves it when another load is attempted', () => {
    const registry = new Registry<number>('Numbers');
    const data = new Map([['zero', 0]]);
    registry.load(data);
    data.set('late', 1);

    expect(registry.get('zero')).toBe(0);
    expect(registry.has('late')).toBe(false);
    expect(() => {
      registry.load({ other: 2 });
    }).toThrow('already been loaded');
    expect(registry.getOptional('other')).toBeNull();
    expect(() => registry.get('missing')).toThrow('Key "missing" does not exist');
  });

  it('exposes no write operations through the read-only interface', () => {
    expectTypeOf<ReadonlyRegistry<number>>().not.toHaveProperty('load');
  });
});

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
