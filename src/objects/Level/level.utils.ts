import type { GridUnits2D } from '../../lib/Vector2/vector2.types';
import type { Walls } from './level.types';

export function isSpaceFree(cell: GridUnits2D, walls: Walls): boolean {
  // Check if walls has an entry at this spot
  return !walls.has(`${cell.x},${cell.y}`);
}
