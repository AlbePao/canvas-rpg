import type { GameObjectConfig } from '../../lib/GameObject/gameObject.types';
import type { Vector2 } from '../../lib/Vector2';

export type ItemConfig = GameObjectConfig & {
  itemKey: string;
};

export type CollectibleItemConfig = ItemConfig & {
  skipCollectAnimation?: boolean;
};

export interface ItemData {
  itemKey: string;
  frame: number;
  position?: Vector2;
}

export type CollectibleItemData = ItemData & {
  skipCollectAnimation: boolean;
} & ({ source: 'level'; id: string } | { source: 'reward' });
