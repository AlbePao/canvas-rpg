import type { ItemData } from '../GameRegistry/gameRegistry.types';

export type InventoryCategory = '';

export type InventoryItem = ItemData & {
  quantity: number;
};

export type InventoryItems = InventoryItem[];
