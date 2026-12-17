import type { GridUnits2D } from '../../lib/Vector2/vector2.types';

export interface LevelConfig {
  id: string;
  heroStartPosition?: GridUnits2D;
}

export type GridCoords = `${number},${number}`;
export type Walls = Set<GridCoords>;
