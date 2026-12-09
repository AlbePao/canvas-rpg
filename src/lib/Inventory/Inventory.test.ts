import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { GameRegistry } from '../GameRegistry';
import { Inventory } from './Inventory';

describe('Inventory', () => {
  const itemKeys = ['inventory-test-z', 'inventory-test-a'] as const;

  beforeAll(() => {
    GameRegistry.items.load({
      'inventory-test-z': { itemKey: 'inventory-test-z', name: 'Zeta', type: 'consumable', frame: 0 },
      'inventory-test-a': { itemKey: 'inventory-test-a', name: 'Alpha', type: 'equipable', frame: 1 },
    });
  });

  afterEach(() => {
    for (const key of itemKeys) {
      while (Inventory.get(key)) {
        Inventory.remove(key);
      }
    }
  });

  it('adds items, aggregates quantities, and returns items sorted by name', () => {
    Inventory.add(itemKeys[0], 2);
    Inventory.add(itemKeys[1]);
    Inventory.add(itemKeys[0]);

    expect(Inventory.get(itemKeys[0])).toMatchObject({ name: 'Zeta', quantity: 3 });
    expect(Inventory.getAll().map(({ name }) => name)).toEqual(['Alpha', 'Zeta']);
  });

  it('decrements one at a time and removes an item when its quantity reaches zero', () => {
    Inventory.add(itemKeys[0], 2);
    Inventory.remove(itemKeys[0]);
    expect(Inventory.get(itemKeys[0])?.quantity).toBe(1);

    Inventory.remove(itemKeys[0]);
    expect(Inventory.get(itemKeys[0])).toBeNull();
  });

  it('ignores null and unknown removals and rejects invalid quantities', () => {
    Inventory.remove(null);
    Inventory.remove('missing-item');

    expect(() => {
      Inventory.add(itemKeys[0], 0);
    }).toThrow(RangeError);
    expect(() => {
      Inventory.add(itemKeys[0], 1.5);
    }).toThrow(RangeError);
    expect(Inventory.getAll()).toEqual([]);
  });
});
