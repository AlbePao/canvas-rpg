import type { DecorationFrames } from '../../objects/Decoration/decoration.types';
import type { ReadonlyRecord } from '../../types/readonlyRecord';
import type { AnimationFrame } from '../Animations/animations.types';
import type { AnimationConfig } from '../FrameIndexPattern/frameIndexPattern.types';
import type { Vector2 } from '../Vector2';
import type { PixelUnits2D } from '../Vector2/vector2.types';
import type { ITEM_TYPES } from './gameRegistry.constants';

export type ItemType = (typeof ITEM_TYPES)[number];

export interface ItemData {
  itemKey: string;
  name: string;
  type: ItemType;
  frame: number;
}

export type AssetData = {
  src: string;
} & Partial<{
  frameSize: PixelUnits2D;
  position: PixelUnits2D;
  hFrames: number;
  vFrames: number;
}>;

export type AssetLoaded = Pick<AssetData, 'hFrames' | 'vFrames'> & {
  frameSize?: Vector2;
  position?: Vector2;
  resource: AssetResource;
};

export interface AssetResource {
  image: HTMLImageElement;
  isLoaded: boolean;
}

export type AssetsToLoad = ReadonlyRecord<string, AssetData>;
export type AssetsRegistry = Map<string, AssetLoaded>;

export type CharsFrameMapRegistry = ReadonlyRecord<string, CharFrameData>;
export interface CharFrameData {
  frame: number;
  width: number;
}

export type ItemsRegistry = ReadonlyRecord<string, ItemData>;
export type DecorationFramesMapRegistry = ReadonlyRecord<string, DecorationFrames>;

export interface AnimationRegistry {
  hero: Partial<ReadonlyRecord<AnimationFrame, AnimationConfig>>;
  npc: Partial<ReadonlyRecord<AnimationFrame, AnimationConfig>>;
  tiles: ReadonlyRecord<string, AnimationConfig>;
}

export const ANIMATION_OBJECT_TYPES = ['npc', 'hero', 'tiles'] satisfies readonly (keyof AnimationRegistry)[];
export type AnimationObjectType = (typeof ANIMATION_OBJECT_TYPES)[number];
