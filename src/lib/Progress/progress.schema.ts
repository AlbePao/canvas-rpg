import { z } from 'zod';
import { CHEST_STATUSES } from '../../objects/Chest/chest.constants';
import { DIRECTIONS } from '../../types/directions';
import { ITEM_TYPES } from '../GameRegistry/gameRegistry.constants';
import { GridCellSchema } from '../GameSchemas';
import type { InventoryItem } from '../Inventory/inventory.types';
import type { ProgressData } from './progress.types';

const InventoryItemSchema = z
  .object({
    itemKey: z.string().min(1),
    name: z.string(),
    type: z.enum(ITEM_TYPES),
    frame: z.number().int().min(0),
    quantity: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
  })
  .strict() satisfies z.ZodType<InventoryItem>;

const LevelObjectStateSchema = z
  .object({
    status: z.enum(CHEST_STATUSES).optional(),
    removed: z.boolean().optional(),
  })
  .strict();

export const ProgressDataSchema = z
  .object({
    levelId: z.string().min(1),
    storyFlags: z.array(z.string()),
    levelsState: z.record(z.string(), z.record(z.string(), LevelObjectStateSchema)),
    hero: z
      .object({
        position: GridCellSchema,
        facingDirection: z.enum(DIRECTIONS),
        inventory: z.array(InventoryItemSchema),
      })
      .strict() satisfies z.ZodType<ProgressData['hero']>,
  })
  .strict() satisfies z.ZodType<ProgressData>;
