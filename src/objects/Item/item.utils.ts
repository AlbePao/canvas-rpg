import { GameRegistry } from '../../lib/GameRegistry';
import type { Vector2 } from '../../lib/Vector2';
import { Sprite } from '../Sprite';

export function createItemSprite(id: string, frame: number, position: Vector2): Sprite {
  return Sprite.fromAsset(GameRegistry.assets.get('items'), {
    id,
    frame,
    position,
  });
}
