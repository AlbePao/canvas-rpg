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
import { isFrameInBounds } from '../Animations/animations.utils';
import type { AnimationConfig, FrameData } from '../FrameIndexPattern/frameIndexPattern.types';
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
import { GridSizeSchema, PixelPositionSchema, SizeSchema } from './common.schema';
import type { ParsedConfigWithKeys } from './gameSchemas.types';
import { parseConfigWithKeys } from './schema.utils';

export const parseAnimations = (data: unknown): AnimationRegistry => {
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

  return AnimationRegistrySchema.parse(data);
};

export const parseArrowDirectionFrameMap = (data: unknown): ReadonlyRecord<string, number> => {
  const ArrowDirectionFrameMapSchema = z.record(z.enum(DIRECTIONS), z.number().int()) satisfies z.ZodType<
    ReadonlyRecord<string, number>
  >;
  return ArrowDirectionFrameMapSchema.parse(data);
};

const AssetDataSchema = z.strictObject({
  src: z.string(),
  frameSize: SizeSchema.optional(),
  position: PixelPositionSchema.optional(),
  hFrames: z.number().int().positive().optional(),
  vFrames: z.number().int().positive().optional(),
}) satisfies z.ZodType<AssetData>;

const AssetsToLoadSchema = z
  .object({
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
  })
  .catchall(AssetDataSchema) satisfies z.ZodType<AssetsToLoad>;

type ParsedAssets = z.output<typeof AssetsToLoadSchema>;

export const BASE_RESOURCE_KEYS = AssetsToLoadSchema.keyof().options;

export const parseAssets = (data: unknown): ParsedConfigWithKeys<ParsedAssets> => {
  const assets = AssetsToLoadSchema.parse(data);
  return { data: assets, keys: Object.keys(assets) };
};

export const parseCharsFrameMap = (data: unknown): CharsFrameMapRegistry => {
  const CharsFrameMapSchema = z
    .record(z.string(), z.strictObject({ frame: z.int(), width: z.int() }) satisfies z.ZodType<CharFrameData>)
    .refine((chars) => Object.keys(chars).length > 0, 'Character frame map must contain at least one entry');
  return CharsFrameMapSchema.parse(data);
};

export const parseChestStatusFrameMap = (data: unknown): ReadonlyRecord<string, number> => {
  const ChestStatusFrameMapSchema = z.record(z.enum(CHEST_STATUSES), z.number().int()) satisfies z.ZodType<
    ReadonlyRecord<string, number>
  >;
  return ChestStatusFrameMapSchema.parse(data);
};

export const parseDecorationsFrameMap = (data: unknown): ParsedConfigWithKeys<DecorationFramesMapRegistry> => {
  const DecorationSchema = z
    .object({
      baseFrame: z.number().int(),
      size: GridSizeSchema.optional(),
    })
    .strict() satisfies z.ZodType<DecorationFrames>;

  const DecorationFramesMapSchema = z.record(
    z.string(),
    DecorationSchema,
  ) satisfies z.ZodType<DecorationFramesMapRegistry>;

  return parseConfigWithKeys(DecorationFramesMapSchema, data, 'Decoration frame map');
};

export const parseItemsRegistry = (data: unknown): ParsedConfigWithKeys<ItemsRegistry> => {
  const ItemDataSchema = z
    .object({
      name: z.string(),
      type: z.enum(ITEM_TYPES),
      frame: z.number().int(),
    })
    .strict() satisfies z.ZodType<Omit<ItemData, 'itemKey'>>;
  const { data: items, keys } = parseConfigWithKeys(z.record(z.string(), ItemDataSchema), data, 'Item registry');
  return {
    data: Object.fromEntries(Object.entries(items).map(([itemKey, item]) => [itemKey, { ...item, itemKey }])),
    keys,
  };
};

export const parseTilesFrameMap = (data: unknown): ParsedConfigWithKeys<ReadonlyRecord<string, number>> => {
  const TilesFrameMapSchema = z.record(z.string(), z.number().int()) satisfies z.ZodType<
    ReadonlyRecord<string, number>
  >;
  return parseConfigWithKeys(TilesFrameMapSchema, data, 'Tile frame map');
};

export function validateConfigFrames(
  assets: Pick<ParsedAssets, 'items' | 'tileset' | 'font'>,
  items: ItemsRegistry,
  tiles: ReadonlyRecord<string, number>,
  chars: CharsFrameMapRegistry,
): void {
  const validateFrame = (assetKey: keyof typeof assets, entry: string, frame: number): void => {
    const { hFrames = 1, vFrames } = assets[assetKey];
    if (!isFrameInBounds(frame, hFrames, vFrames)) {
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
