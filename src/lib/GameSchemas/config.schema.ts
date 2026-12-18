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
import type { BASE_RESOURCE_KEYS } from '../GameRegistry/gameRegistry.constants';
import { ITEM_TYPES } from '../GameRegistry/gameRegistry.constants';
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
import { GridCellSchema, PixelPositionSchema, SizeSchema } from './common.schema';
import type { ParsedConfigWithKeys } from './gameSchemas.types';
import { parseConfigWithKeys } from './schema.utils';

export const parseAnimations = (data: unknown): ParsedConfigWithKeys<AnimationRegistry> => {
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

  return parseConfigWithKeys(AnimationRegistrySchema, data);
};

export const parseArrowDirectionFrameMap = (data: unknown): ParsedConfigWithKeys<ReadonlyRecord<string, number>> => {
  const ArrowDirectionFrameMapSchema = z.record(z.enum(DIRECTIONS), z.number().int()) satisfies z.ZodType<
    ReadonlyRecord<string, number>
  >;
  return parseConfigWithKeys(ArrowDirectionFrameMapSchema, data);
};

type ParsedAssets = AssetsToLoad & Record<(typeof BASE_RESOURCE_KEYS)[number], AssetData>;

export const parseAssets = (data: unknown): ParsedConfigWithKeys<ParsedAssets> => {
  const AssetDataSchema = z
    .object({
      src: z.string(),
      frameSize: SizeSchema.optional(),
      position: PixelPositionSchema.optional(),
      hFrames: z.number().int().positive().optional(),
      vFrames: z.number().int().positive().optional(),
    })
    .strict() satisfies z.ZodType<AssetData>;

  const requiredAssets = {
    chest: AssetDataSchema,
    exit: AssetDataSchema,
    hero: AssetDataSchema,
    items: AssetDataSchema,
    portraits: AssetDataSchema,
    shadow: AssetDataSchema,
    font: AssetDataSchema,
    backdrop: AssetDataSchema,
    tileset: AssetDataSchema,
    arrows: AssetDataSchema,
  } satisfies Record<(typeof BASE_RESOURCE_KEYS)[number], typeof AssetDataSchema>;
  const AssetsToLoadSchema = z.object(requiredAssets).catchall(AssetDataSchema) satisfies z.ZodType<ParsedAssets>;

  return parseConfigWithKeys(AssetsToLoadSchema, data);
};

export const parseCharsFrameMap = (data: unknown): ParsedConfigWithKeys<CharsFrameMapRegistry> => {
  const CharsFrameMapSchema = z.record(
    z.string(),
    z.object({ frame: z.number().int(), width: z.number().int() }).strict() satisfies z.ZodType<CharFrameData>,
  ) satisfies z.ZodType<CharsFrameMapRegistry>;
  return parseConfigWithKeys(CharsFrameMapSchema, data);
};

export const parseChestStatusFrameMap = (data: unknown): ParsedConfigWithKeys<ReadonlyRecord<string, number>> => {
  const ChestStatusFrameMapSchema = z.record(z.enum(CHEST_STATUSES), z.number().int()) satisfies z.ZodType<
    ReadonlyRecord<string, number>
  >;
  return parseConfigWithKeys(ChestStatusFrameMapSchema, data);
};

export const parseDecorationsFrameMap = (data: unknown): ParsedConfigWithKeys<DecorationFramesMapRegistry> => {
  const DecorationSchema = z
    .object({
      baseFrame: z.number().int(),
      size: SizeSchema.and(GridCellSchema).optional(),
    })
    .strict() satisfies z.ZodType<DecorationFrames>;

  const DecorationFramesMapSchema = z.record(
    z.string(),
    DecorationSchema,
  ) satisfies z.ZodType<DecorationFramesMapRegistry>;

  return parseConfigWithKeys(DecorationFramesMapSchema, data);
};

export const parseItemsRegistry = (data: unknown): ParsedConfigWithKeys<ItemsRegistry> => {
  const ItemDataSchema = z
    .object({
      itemKey: z.string(),
      name: z.string(),
      type: z.enum(ITEM_TYPES),
      frame: z.number().int(),
    })
    .strict() satisfies z.ZodType<ItemData>;
  const schema = z.record(z.string(), ItemDataSchema).superRefine((items, ctx) => {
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

  return parseConfigWithKeys(schema, data);
};

export const parseTilesFrameMap = (data: unknown): ParsedConfigWithKeys<ReadonlyRecord<string, number>> => {
  const TilesFrameMapSchema = z.record(z.string(), z.number().int()) satisfies z.ZodType<
    ReadonlyRecord<string, number>
  >;
  return parseConfigWithKeys(TilesFrameMapSchema, data);
};

export function validateConfigFrames(
  assets: Pick<ParsedAssets, 'items' | 'tileset' | 'font'>,
  items: ItemsRegistry,
  tiles: ReadonlyRecord<string, number>,
  chars: CharsFrameMapRegistry,
): void {
  const validateFrame = (assetKey: keyof typeof assets, entry: string, frame: number): void => {
    const { hFrames = 1, vFrames } = assets[assetKey];
    if (frame < 0 || (vFrames !== undefined && frame >= hFrames * vFrames)) {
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
