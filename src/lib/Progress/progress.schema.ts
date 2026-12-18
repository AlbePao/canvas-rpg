import { z } from 'zod';
import { CHEST_STATUSES } from '../../objects/Chest/chest.constants';
import { DIRECTIONS } from '../../types/directions';
import { GridCellSchema } from '../GameSchemas/common.schema';
import type { InventoryEntry } from '../Inventory/inventory.types';
import type { LevelObjectState } from '../LevelStateManager/levelStateManager.types';
import type { ProgressData } from './progress.types';

const InventoryEntrySchema = z.strictObject({
  itemKey: z.string().min(1),
  quantity: z.int().positive(),
}) satisfies z.ZodType<InventoryEntry>;

const LevelObjectStateSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('Chest'),
      status: z.enum(CHEST_STATUSES).optional(),
      removed: z.boolean().optional(),
    })
    .strict() satisfies z.ZodType<Extract<LevelObjectState, { type: 'Chest' }>>,
  z
    .object({
      type: z.literal('CollectibleItem'),
      removed: z.boolean().optional(),
    })
    .strict() satisfies z.ZodType<Extract<LevelObjectState, { type: 'CollectibleItem' }>>,
  z
    .object({
      type: z.literal('Npc'),
      removed: z.boolean().optional(),
    })
    .strict() satisfies z.ZodType<Extract<LevelObjectState, { type: 'Npc' }>>,
]) satisfies z.ZodType<LevelObjectState>;

export const ProgressDataSchema = z
  .object({
    levelId: z.string().min(1),
    storyFlags: z.array(z.string()),
    levelsState: z.record(z.string(), z.record(z.string(), LevelObjectStateSchema)),
    hero: z
      .object({
        position: GridCellSchema,
        facingDirection: z.enum(DIRECTIONS),
        inventory: z.array(InventoryEntrySchema),
      })
      .strict() satisfies z.ZodType<ProgressData['hero']>,
  })
  .strict() satisfies z.ZodType<ProgressData>;
