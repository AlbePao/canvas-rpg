import type { DecorationFrames } from '../../objects/Decoration/decoration.types';
import type { LevelMap } from '../../objects/LevelBuilder/levelBuilder.types';
import type { ReadonlyRecord } from '../../types/readonlyRecord';
import type { AnimationConfig } from '../FrameIndexPattern/frameIndexPattern.types';
import { IncrementalRegistry } from '../IncrementalRegistry';
import { Registry } from '../Registry';
import type {
  AnimationObjectType,
  AnimationRegistry,
  AssetLoaded,
  CharFrameData,
  ItemData,
} from './gameRegistry.types';

function createGameRegistry(): Readonly<{
  levels: IncrementalRegistry<LevelMap>;
  assets: Registry<AssetLoaded>;
  arrowDirections: Registry<number>;
  chars: Registry<CharFrameData>;
  items: Registry<ItemData>;
  tiles: Registry<number>;
  chestStatuses: Registry<number>;
  decorations: Registry<DecorationFrames>;
  loadLevelsIdsRegistry: (levelIds: string[]) => void;
  loadAnimationsRegistry: (data: AnimationRegistry) => void;
  getFirstLevelId: () => string;
  getLevelIds: () => string[];
  hasLevelId: (levelId: string) => boolean;
  getAnimationConfig: (objectType: AnimationObjectType, key?: string) => ReadonlyRecord<string, AnimationConfig> | null;
}> {
  let levelsIdsRegistry = new Set<string>();
  let animationsRegistry: AnimationRegistry | null = null;

  return {
    levels: new IncrementalRegistry<LevelMap>('Levels'),
    assets: new Registry<AssetLoaded>('Assets'),
    arrowDirections: new Registry<number>('ArrowDirections'),
    chars: new Registry<CharFrameData>('Chars'),
    items: new Registry<ItemData>('Items'),
    tiles: new Registry<number>('Tiles'),
    chestStatuses: new Registry<number>('ChestStatuses'),
    decorations: new Registry<DecorationFrames>('Decorations'),

    loadLevelsIdsRegistry(levelIds: string[]): void {
      if (levelsIdsRegistry.size > 0) {
        throw new DOMException('Levels IDs registry has already been loaded.', 'InvalidStateError');
      }
      levelsIdsRegistry = new Set(levelIds);
    },

    loadAnimationsRegistry(data: AnimationRegistry): void {
      if (animationsRegistry !== null) {
        throw new DOMException('Animations registry has already been loaded.', 'InvalidStateError');
      }
      animationsRegistry = data;
    },

    getFirstLevelId(): string {
      const firstLevelId = levelsIdsRegistry.values().next().value;

      if (firstLevelId === undefined) {
        throw new DOMException('No levels have been loaded into the registry.', 'NotFoundError');
      }

      return firstLevelId;
    },

    getLevelIds(): string[] {
      return [...levelsIdsRegistry];
    },

    hasLevelId(levelId: string): boolean {
      return levelsIdsRegistry.has(levelId);
    },

    getAnimationConfig(objectType: AnimationObjectType, key?: string): ReadonlyRecord<string, AnimationConfig> | null {
      if (!animationsRegistry) {
        return null;
      }

      if (objectType === 'tiles') {
        const tilesAnimations = animationsRegistry.tiles;

        if (key) {
          const animationConfig = tilesAnimations?.[key];
          return animationConfig ? { [key]: animationConfig } : null;
        }

        return tilesAnimations ?? null;
      }

      return animationsRegistry[objectType] ?? null;
    },
  } as const;
}

export const GameRegistry = createGameRegistry();
