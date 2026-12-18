import { z } from 'zod';
import type { LevelBackground, LevelMap, LevelObjects } from '../../objects/LevelBuilder/levelBuilder.types';
import { GridCellSchema, WallCoordSchema } from './common.schema';
import type { LevelSchemas } from './gameSchemas.types';
import { createLevelObjectsSchema } from './levelObjects.schema';

export const createLevelMapSchema = (schemas: LevelSchemas): z.ZodType<LevelMap> => {
  const levelsIdsSchema = z.enum(schemas.levelsIds) satisfies z.ZodType<LevelSchemas['levelsIds'][number]>;
  const tileKeysSchema = z.enum(schemas.tileKeys) satisfies z.ZodType<LevelSchemas['tileKeys'][number]>;
  const assetKeysSchema = z.enum(schemas.assetKeys) satisfies z.ZodType<LevelSchemas['assetKeys'][number]>;

  const LevelObjectsSchema = createLevelObjectsSchema({
    assetKey: assetKeysSchema,
    decorationKey: z.enum(schemas.decorationKeys),
    itemKey: z.enum(schemas.itemKeys),
    levelId: levelsIdsSchema,
  }) satisfies z.ZodType<LevelObjects>;

  const LevelBackgroundSchema = z
    .object({
      resource: assetKeysSchema,
    })
    .strict() satisfies z.ZodType<LevelBackground>;

  const baseSchema = z
    .object({
      id: levelsIdsSchema,
      background: LevelBackgroundSchema.optional(),
      heroDefaultPosition: GridCellSchema,
      gameObjects: z.array(LevelObjectsSchema),
      walls: z.array(WallCoordSchema),
      tiles: z.record(WallCoordSchema, tileKeysSchema.nullable()),
    })
    .strict() satisfies z.ZodType<LevelMap>;

  return baseSchema.superRefine((data, ctx) => {
    const ids = new Set<string>();
    for (const obj of data.gameObjects) {
      if (ids.has(obj.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['gameObjects'],
          message: `Duplicate object id in level "${data.id}": ${obj.id}`,
        });
      }
      ids.add(obj.id);
    }
  }) satisfies z.ZodType<LevelMap>;
};
