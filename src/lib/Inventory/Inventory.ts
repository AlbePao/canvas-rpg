import { GameRegistry } from '../GameRegistry';
import type { InventoryItem } from './inventory.types';

function createInventory(): Readonly<{
  add: (itemKey: string, quantity?: number) => void;
  remove: (itemKey: string | null) => void;
  getAll: () => InventoryItem[];
  get: (itemKey: string) => InventoryItem | null;
}> {
  const itemsMap = new Map<string, InventoryItem>();

  return {
    add(itemKey: string, quantity = 1): void {
      if (!Number.isSafeInteger(quantity) || quantity < 1) {
        throw new RangeError(`Inventory: quantity must be a positive safe integer, received ${quantity}`);
      }

      const existing = itemsMap.get(itemKey);

      if (existing) {
        if (!Number.isSafeInteger(existing.quantity + quantity)) {
          throw new RangeError(`Inventory: quantity for "${itemKey}" exceeds the safe integer range`);
        }

        existing.quantity += quantity;
      } else {
        itemsMap.set(itemKey, {
          ...GameRegistry.items.get(itemKey),
          quantity,
        });
      }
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
