import type { Coords2D } from '../../lib/Vector2/vector2.types';
import type { Directions } from '../../types/directions';
import type { ChestConfig } from '../Chest/chest.types';
import type { DecorationConfig } from '../Decoration/decoration.types';
import type { ExitConfig } from '../Exit/exit.types';
import type { CollectibleItemConfig } from '../Item/item.types';
import type { Level } from '../Level';
import type { GridCoords, LevelConfig } from '../Level/level.types';
import type { NpcConfig } from '../Npc/npc.types';

export type LevelBuilderConfig = LevelConfig & {
  heroFacingDirection?: Directions;
};

export type LevelCollectibleItem = CollectibleItemConfig & {
  type: 'CollectibleItem';
};

export type LevelChestItem = ChestConfig & {
  type: 'Chest';
};

export type LevelNpc = NpcConfig & {
  type: 'Npc';
};

export type LevelDecoration = DecorationConfig & {
  type: 'Decoration';
};

export type LevelExit = ExitConfig & {
  type: 'Exit';
};

export type LevelObjects = LevelCollectibleItem | LevelChestItem | LevelNpc | LevelDecoration | LevelExit;

export interface LevelBackground {
  resource: string;
  frameSize: Coords2D;
}

export interface LevelMap {
  id: string;
  background?: LevelBackground;
  heroDefaultPosition: Coords2D;
  gameObjects: LevelObjects[];
  walls: GridCoords[];
  tiles: Record<GridCoords, string | null>;
}

export interface LevelTransitionConfig {
  fromLevelId: string;
  toLevelId: string;
  // Called after the next level's data is ready, so the new level is only built once it can be
  createLevel: () => Level;
  // Called when loading or building the next level fails, so the caller can allow a new attempt
  onFailure: () => void;
}
