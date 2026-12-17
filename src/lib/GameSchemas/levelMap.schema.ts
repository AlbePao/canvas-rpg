import { z } from 'zod';
import type { LevelBackground, LevelMap } from '../../objects/LevelBuilder/levelBuilder.types';
import { GridCellSchema, WallCoordSchema } from './common.schema';
import type { LevelSchemas } from './gameSchemas.types';
import { createLevelObjectsSchema } from './levelObjects.schema';

export const createLevelMapSchema = (schemas: LevelSchemas): z.ZodType<LevelMap> => {
  const levelsIdsSchema = z.enum(schemas.levelsIds);
  const tileKeysSchema = z.enum(schemas.tileKeys);
  const assetKeysSchema = z.enum(schemas.assetKeys);

  const LevelObjectsSchema = createLevelObjectsSchema(schemas);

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
  });
};
