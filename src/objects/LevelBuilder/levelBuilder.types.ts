import type { GridUnits2D } from '../../lib/Vector2/vector2.types';
import type { Directions } from '../../types/directions';
import type { ChestConfig } from '../Chest/chest.types';
import type { DecorationConfig } from '../Decoration/decoration.types';
import type { ExitConfig } from '../Exit/exit.types';
import type { CollectibleItemConfig } from '../Item/item.types';
import type { GridCoords, LevelConfig } from '../Level/level.types';
import type { NpcConfig } from '../Npc/npc.types';

export type LevelBuilderConfig = LevelConfig & {
  heroStartPosition?: GridUnits2D;
  heroFacingDirection?: Directions;
};

type GridLevelObject<T> = Omit<T, 'x' | 'y'> & GridUnits2D;

export type LevelCollectibleItem = GridLevelObject<CollectibleItemConfig> & {
  type: 'CollectibleItem';
};

export type LevelChestItem = GridLevelObject<ChestConfig> & {
  type: 'Chest';
};

export type LevelNpc = GridLevelObject<NpcConfig> & {
  type: 'Npc';
};

export type LevelDecoration = GridLevelObject<DecorationConfig> & {
  type: 'Decoration';
};

export type LevelExit = GridLevelObject<ExitConfig> & {
  type: 'Exit';
};

export type LevelObjects = LevelCollectibleItem | LevelChestItem | LevelNpc | LevelDecoration | LevelExit;

export interface LevelBackground {
  resource: string;
}

export interface LevelMap {
  id: string;
  background?: LevelBackground;
  heroDefaultPosition: GridUnits2D;
  gameObjects: LevelObjects[];
  walls: GridCoords[];
  tiles: Record<GridCoords, string | null>;
}
