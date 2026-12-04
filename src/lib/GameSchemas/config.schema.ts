import { z } from 'zod';
import { CHEST_STATUSES } from '../../objects/Chest/chest.constants';
import type { DecorationFrames } from '../../objects/Decoration/decoration.types';
import { DIRECTIONS } from '../../types/directions';
import type { ReadonlyRecord } from '../../types/readonlyRecord';
import {
  ANIMATION_COLLECT_FRAMES,
  ANIMATION_STANDING_FRAMES,
  ANIMATION_WALKING_FRAMES,
} from '../Animations/animations.constants';
import type { AnimationFrame } from '../Animations/animations.types';
import type { AnimationConfig, FrameData } from '../FrameIndexPattern/frameIndexPattern.types';
import { BASE_RESOURCE_KEYS, ITEM_TYPES } from '../GameRegistry/gameRegistry.constants';
import type {
  AnimationRegistry,
  AssetData,
  AssetsToLoad,
  CharFrameData,
  CharsFrameMapRegistry,
  DecorationFramesMapRegistry,
  ItemData,
  ItemsRegistry,
} from '../GameRegistry/gameRegistry.types';
import { Coords2DSchema } from './common.schema';
import type { SchemaWithKeys } from './gameSchemas.types';
import { createSchemaWithKeys } from './schema.helpers';

export const createAnimationsSchema = (data: unknown): SchemaWithKeys<AnimationRegistry> => {
  const AnimationFrameSchema = z
    .object({
      time: z.number().int(),
      frame: z.number().int(),
    })
    .strict() satisfies z.ZodType<FrameData>;

  const AnimationConfigSchema = z
    .object({
      duration: z.number().int(),
      frames: z.array(AnimationFrameSchema),
    })
    .strict() satisfies z.ZodType<AnimationConfig>;

  const CharacterAnimationSchema = z
    .object(
      Object.fromEntries(
        [...ANIMATION_STANDING_FRAMES, ...ANIMATION_WALKING_FRAMES, ...ANIMATION_COLLECT_FRAMES].map((frame) => [
          frame,
          AnimationConfigSchema,
        ]),
      ),
    )
    .partial()
    .strict() satisfies z.ZodType<Partial<ReadonlyRecord<AnimationFrame, AnimationConfig>>>;

  const AnimationRegistrySchema = z
    .object({
      npc: CharacterAnimationSchema,
      hero: CharacterAnimationSchema,
      tiles: z.record(z.string(), AnimationConfigSchema) satisfies z.ZodType<ReadonlyRecord<string, AnimationConfig>>,
    })
    .strict() satisfies z.ZodType<AnimationRegistry>;

  return createSchemaWithKeys(AnimationRegistrySchema, data);
};

export const createArrowDirectionFrameMapSchema = (data: unknown): SchemaWithKeys<ReadonlyRecord<string, number>> => {
  const ArrowDirectionFrameMapSchema = z.record(z.enum(DIRECTIONS), z.number().int()) satisfies z.ZodType<
    ReadonlyRecord<string, number>
  >;
  return createSchemaWithKeys(ArrowDirectionFrameMapSchema, data);
};

export const createAssetsSchema = (data: unknown): SchemaWithKeys<AssetsToLoad> => {
  const AssetDataSchema = z
    .object({
      src: z.string(),
      frameSize: Coords2DSchema.optional(),
      position: Coords2DSchema.optional(),
      hFrames: z.number().int().positive().optional(),
      vFrames: z.number().int().positive().optional(),
    })
    .strict() satisfies z.ZodType<AssetData>;

  const AssetsToLoadSchema = z
    .object(Object.fromEntries([...BASE_RESOURCE_KEYS].map((key) => [key, AssetDataSchema])))
    .catchall(AssetDataSchema);

  return createSchemaWithKeys(AssetsToLoadSchema, data);
};

export const createCharsFrameMapSchema = (data: unknown): SchemaWithKeys<CharsFrameMapRegistry> => {
  const CharsFrameMapSchema = z.record(
    z.string(),
    z.object({ frame: z.number().int(), width: z.number().int() }).strict() satisfies z.ZodType<CharFrameData>,
  ) satisfies z.ZodType<CharsFrameMapRegistry>;
  return createSchemaWithKeys(CharsFrameMapSchema, data);
};

export const createChestStatusFrameMapSchema = (data: unknown): SchemaWithKeys<ReadonlyRecord<string, number>> => {
  const ChestStatusFrameMapSchema = z.record(z.enum(CHEST_STATUSES), z.number().int()) satisfies z.ZodType<
    ReadonlyRecord<string, number>
  >;
  return createSchemaWithKeys(ChestStatusFrameMapSchema, data);
};

export const createDecorationsFrameMapSchema = (data: unknown): SchemaWithKeys<DecorationFramesMapRegistry> => {
  const DecorationSchema = z
    .object({
      baseFrame: z.number().int(),
      size: Coords2DSchema.optional(),
    })
    .strict() satisfies z.ZodType<DecorationFrames>;

  const DecorationFramesMapSchema = z.record(
    z.string(),
    DecorationSchema,
  ) satisfies z.ZodType<DecorationFramesMapRegistry>;

  return createSchemaWithKeys(DecorationFramesMapSchema, data);
};

export const createItemsRegistrySchema = (data: unknown): SchemaWithKeys<ItemsRegistry> => {
  const parsedData = z.record(z.string(), z.unknown()).parse(data);
  // We use .nonempty() because z.enum needs at least one element
  const itemKeys = z.array(z.string()).nonempty().parse(Object.keys(parsedData));

  const ItemKeysSchema = z.enum(itemKeys) satisfies z.ZodType<string>;
  const ItemDataSchema = z
    .object({
      itemKey: ItemKeysSchema,
      name: z.string(),
      type: z.enum(ITEM_TYPES),
      frame: z.number().int(),
    })
    .strict() satisfies z.ZodType<ItemData>;
  const schema = z.record(ItemKeysSchema, ItemDataSchema).superRefine((items, ctx) => {
    for (const [key, item] of Object.entries(items)) {
      if (item.itemKey !== key) {
        ctx.addIssue({
          code: 'custom',
          path: [key, 'itemKey'],
          message: `Item key "${item.itemKey}" does not match registry key "${key}"`,
        });
      }
    }
  }) satisfies z.ZodType<ItemsRegistry>;

  return { schema, keys: itemKeys };
};

export const createTilesFrameMapSchema = (data: unknown): SchemaWithKeys<ReadonlyRecord<string, number>> => {
  const TilesFrameMapSchema = z.record(z.string(), z.number().int()) satisfies z.ZodType<
    ReadonlyRecord<string, number>
  >;
  return createSchemaWithKeys(TilesFrameMapSchema, data);
};

export function validateConfigFrames(
  assets: AssetsToLoad,
  items: ItemsRegistry,
  tiles: ReadonlyRecord<string, number>,
  chars: CharsFrameMapRegistry,
): void {
  const validateFrame = (assetKey: string, entry: string, frame: number): void => {
    const asset = assets[assetKey];
    if (!asset) {
      throw new TypeError(`Missing asset "${assetKey}" for ${entry}`);
    }

    const { hFrames = 1, vFrames } = asset;
    if (!Number.isSafeInteger(frame) || frame < 0 || (vFrames !== undefined && frame >= hFrames * vFrames)) {
      throw new RangeError(`${entry}: frame ${frame} is out of bounds for asset "${assetKey}"`);
    }
  };

  for (const [key, item] of Object.entries(items)) {
    validateFrame('items', `Item "${key}"`, item.frame);
  }
  for (const [key, frame] of Object.entries(tiles)) {
    validateFrame('tileset', `Tile "${key}"`, frame);
  }
  for (const [key, char] of Object.entries(chars)) {
    validateFrame('font', `Character "${key}"`, char.frame);
  }
}
