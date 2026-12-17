import type { GameObjectConfig } from '../../lib/GameObject/gameObject.types';
import type { Directions } from '../../types/directions';

export type LevelTileHeroBehaviorDirection = Directions | 'facingDirection';

export type LevelTileHeroBehavior =
  | {
      behavior: 'jump';
      direction?: never;
      speed?: never;
    }
  | {
      behavior: 'move' | 'spin' | 'slide';
      direction: LevelTileHeroBehaviorDirection;
      speed?: number;
    };

export interface LevelTileConfig extends GameObjectConfig {
  tileName: string;
  heroBehavior?: LevelTileHeroBehavior;
}
