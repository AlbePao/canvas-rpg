import type { GameObjectConfig } from '../../lib/GameObject/gameObject.types';
import type { Directions } from '../../types/directions';

export type ArrowIndicatorConfig = GameObjectConfig & {
  direction: Directions;
};
