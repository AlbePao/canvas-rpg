import type { GameObjectConfig } from '../../lib/GameObject/gameObject.types';
import { GameRegistry } from '../../lib/GameRegistry';
import { Vector2 } from '../../lib/Vector2';
import type { PixelUnits2D } from '../../lib/Vector2/vector2.types';
import { Sprite } from '../Sprite';

export function createStartingPosition(id: string, { x, y }: PixelUnits2D): Sprite {
  const { assets, tiles } = GameRegistry;
  return Sprite.fromAsset(assets.get('tileset'), {
    id,
    frame: tiles.get('tallGrassBgSnow'),
    position: new Vector2(x, y),
  });
}

export function checkCombatantsDuplicateIds(gameObjects: GameObjectConfig[]): boolean {
  const seenIds = new Set<string>();
  const hasDuplicatedIds = gameObjects.some(({ id }) => {
    if (seenIds.has(id)) {
      return true;
    }
    seenIds.add(id);
    return false;
  });

  return hasDuplicatedIds;
}
