import type { Coords2D } from '../Vector2/vector2.types';
import type { GAME_OBJECT_DRAW_LAYERS } from './gameObject.constants';

export type GameObjectConfig = {
  id: string;
} & Partial<Coords2D>;

export type GameObjectDrawLayer = (typeof GAME_OBJECT_DRAW_LAYERS)[number];
