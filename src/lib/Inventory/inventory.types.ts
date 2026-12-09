import type { ItemData } from '../GameRegistry/gameRegistry.types';

export type InventoryItem = ItemData & {
  quantity: number;
};

export type InventoryItems = InventoryItem[];
