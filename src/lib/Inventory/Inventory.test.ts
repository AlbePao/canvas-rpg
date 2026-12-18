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
    Inventory.restore([]);
  });

  it('adds items, aggregates quantities, and returns items sorted by name', () => {
    Inventory.add(itemKeys[0], 2);
    Inventory.add(itemKeys[1]);
    Inventory.add(itemKeys[0]);

    expect(Inventory.getAll()).toMatchObject([
      { itemKey: itemKeys[1], name: 'Alpha', quantity: 1 },
      { itemKey: itemKeys[0], name: 'Zeta', quantity: 3 },
    ]);
  });

  it('decrements one at a time and removes an item when its quantity reaches zero', () => {
    Inventory.add(itemKeys[0], 2);
    Inventory.remove(itemKeys[0]);
    expect(Inventory.getAll()).toMatchObject([{ itemKey: itemKeys[0], quantity: 1 }]);

    Inventory.remove(itemKeys[0]);
    expect(Inventory.getAll()).toEqual([]);
  });

  it('ignores null and unknown removals', () => {
    Inventory.remove(null);
    Inventory.remove('missing-item');

    expect(Inventory.getAll()).toEqual([]);
  });
});
