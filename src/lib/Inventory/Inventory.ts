import { GameRegistry } from '../GameRegistry';
import type { InventoryItem } from './inventory.types';

function createInventory(): Readonly<{
  add: (itemKey: string, quantity?: number) => void;
  restore: (entries: Pick<InventoryItem, 'itemKey' | 'quantity'>[]) => void;
  remove: (itemKey: string | null) => void;
  getAll: () => InventoryItem[];
  get: (itemKey: string) => InventoryItem | null;
}> {
  let itemsMap = new Map<string, InventoryItem>();

  const addItem = (items: Map<string, InventoryItem>, itemKey: string, quantity: number): void => {
    const existing = items.get(itemKey);
    if (existing) {
      existing.quantity += quantity;
    } else {
      items.set(itemKey, { ...GameRegistry.items.get(itemKey), quantity });
    }
  };

  return {
    add(itemKey: string, quantity = 1): void {
      addItem(itemsMap, itemKey, quantity);
    },

    restore(entries): void {
      const restored = new Map<string, InventoryItem>();
      for (const { itemKey, quantity } of entries) {
        addItem(restored, itemKey, quantity);
      }
      itemsMap = restored;
    },

    remove(itemKey: string | null): void {
      if (!itemKey) {
        return;
      }

      const existing = itemsMap.get(itemKey);

      if (existing) {
        existing.quantity -= 1;
        if (existing.quantity < 1) {
          itemsMap.delete(itemKey);
        }
      }
    },

    getAll(): InventoryItem[] {
      return [...itemsMap.values()].sort((a, b) => {
        if (a.name < b.name) {
          return -1;
        }

        if (a.name > b.name) {
          return 1;
        }
        return 0;
      });
    },

    get(itemKey: string): InventoryItem | null {
      return itemsMap.get(itemKey) ?? null;
    },
  } as const;
}

export const Inventory = createInventory();
