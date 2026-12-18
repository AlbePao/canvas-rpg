import { z } from 'zod';
import { CHEST_STATUSES } from '../../objects/Chest/chest.constants';
import type {
  LevelChestItem,
  LevelCollectibleItem,
  LevelDecoration,
  LevelExit,
  LevelNpc,
  LevelObjects,
} from '../../objects/LevelBuilder/levelBuilder.types';
import type { NpcBehavior } from '../../objects/Npc/npc.types';
import { DIRECTIONS } from '../../types/directions';
import { GAME_OBJECT_DRAW_LAYERS } from '../GameObject/gameObject.constants';
import { GridCellSchema, GridCellShape } from './common.schema';
import { createChestInteractionConfigSchema, createInteractionConfigSchema } from './interactions.schema';

const objectShape = { id: z.string(), ...GridCellShape };

export const createLevelObjectsSchema = ({
  assetKey,
  decorationKey,
  itemKey,
  levelId,
}: {
  assetKey: z.ZodType<string>;
  decorationKey: z.ZodType<string>;
  itemKey: z.ZodType<string>;
  levelId: z.ZodType<string>;
}): z.ZodType<LevelObjects> => {
  const NpcBehaviorSchema = z.discriminatedUnion('type', [
    z
      .object({ type: z.literal('walk'), direction: z.enum(DIRECTIONS), speed: z.number().positive().optional() })
      .strict() satisfies z.ZodType<NpcBehavior>,
    z
      .object({ type: z.literal('stand'), direction: z.enum(DIRECTIONS), duration: z.number().optional() })
      .strict() satisfies z.ZodType<NpcBehavior>,
  ]) satisfies z.ZodType<NpcBehavior>;

  return z.discriminatedUnion('type', [
    z
      .object({
        type: z.literal('CollectibleItem'),
        ...objectShape,
        itemKey,
        skipCollectAnimation: z.boolean().optional(),
      })
      .strict() satisfies z.ZodType<LevelCollectibleItem>,
    z
      .object({
        type: z.literal('Decoration'),
        ...objectShape,
        key: decorationKey,
        isSolid: z.boolean().optional(),
        drawLayer: z.enum(GAME_OBJECT_DRAW_LAYERS).optional(),
      })
      .strict() satisfies z.ZodType<LevelDecoration>,
    z
      .object({
        type: z.literal('Exit'),
        ...objectShape,
        newLevelId: levelId,
        newHeroPosition: GridCellSchema,
      })
      .strict() satisfies z.ZodType<LevelExit>,
    z
      .object({
        type: z.literal('Chest'),
        ...objectShape,
        status: z.enum(CHEST_STATUSES).optional(),
        removeAfterLoot: z.boolean().optional(),
        interactionConfig: createChestInteractionConfigSchema(itemKey),
      })
      .strict() satisfies z.ZodType<LevelChestItem>,
    z
      .object({
        type: z.literal('Npc'),
        ...objectShape,
        behaviorConfig: z.array(NpcBehaviorSchema).optional(),
        npc: assetKey,
        facingDirection: z.enum(DIRECTIONS).optional(),
        interactionConfig: createInteractionConfigSchema(itemKey, assetKey),
      })
      .strict() satisfies z.ZodType<LevelNpc>,
  ]) satisfies z.ZodType<LevelObjects>;
};
