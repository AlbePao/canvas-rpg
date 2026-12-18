import { describe, expect, expectTypeOf, it } from 'vitest';
import { Registry } from './Registry';
import type { ReadonlyRegistry } from './registry.types';

describe('Registry', () => {
  it('returns stored false and empty string values instead of reporting them missing', () => {
    const registry = new Registry<boolean | string>('Values');
    registry.load({ disabled: false, blank: '' });

    expect(registry.get('disabled')).toBe(false);
    expect(registry.get('blank')).toBe('');
  });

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
