import type { GameObjectConfig } from '../../lib/GameObject/gameObject.types';
import type { Sprite } from '../Sprite';

export type BackdropFrames = [Sprite, Sprite, Sprite, Sprite, Sprite, Sprite, Sprite, Sprite, Sprite];

export interface BoxBackdropConfig extends GameObjectConfig {
  width: number; // Width in grid cells (16px per cell)
  height: number; // Height in grid cells (16px per cell)
}
