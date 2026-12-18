import type { Directions } from '../../types/directions';
import type { InventoryEntry } from '../Inventory/inventory.types';
import type { LevelsState } from '../LevelStateManager/levelStateManager.types';
import type { GridUnits2D } from '../Vector2/vector2.types';

export interface ProgressData {
  levelId: string;
  storyFlags: string[];
  levelsState: LevelsState;
  hero: {
    position: GridUnits2D;
    facingDirection: Directions;
    inventory: InventoryEntry[];
  };
}
