import type { GameObjectConfig } from '../../lib/GameObject/gameObject.types';
import type { GridUnits2D } from '../../lib/Vector2/vector2.types';

export interface ExitData {
  newLevelId: string;
  newHeroPosition: GridUnits2D;
}

export type ExitConfig = GameObjectConfig & ExitData;
