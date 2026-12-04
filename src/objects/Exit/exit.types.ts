import type { GameObjectConfig } from '../../lib/GameObject/gameObject.types';
import type { Vector2 } from '../../lib/Vector2';
import type { Coords2D } from '../../lib/Vector2/vector2.types';

interface ExitLevelData {
  newLevelId: string;
  newHeroPosition: Coords2D;
}

export type ExitConfig = GameObjectConfig & ExitLevelData;

export type ExitData = {
  id: string;
  position: Vector2;
} & ExitLevelData;
