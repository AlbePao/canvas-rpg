export interface LevelConfig {
  id: string;
}

export type GridCoords = `${number},${number}`;
export type Walls = Set<GridCoords>;
