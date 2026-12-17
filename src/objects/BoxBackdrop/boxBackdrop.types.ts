import type { GameObjectConfig } from '../../lib/GameObject/gameObject.types';
import type { Sprite } from '../Sprite';

export type BackdropFrames = [Sprite, Sprite, Sprite, Sprite, Sprite, Sprite, Sprite, Sprite, Sprite];

export interface BoxBackdropConfig extends GameObjectConfig {
  width: number; // Logical pixels
  height: number; // Logical pixels
}
