import { GameRegistry } from '../../lib/GameRegistry';
import { Vector2 } from '../../lib/Vector2';
import type { PixelUnits2D } from '../../lib/Vector2/vector2.types';
import { Sprite } from '../Sprite';

export function createStartingPosition(id: string, { x, y }: PixelUnits2D): Sprite {
  const { assets, tiles } = GameRegistry;
  const { hFrames, vFrames, frameSize, resource } = assets.get('tileset');

  return new Sprite({
    id,
    resource,
    frameSize,
    hFrames,
    vFrames,
    frame: tiles.get('tallGrassBgSnow'),
    position: new Vector2(x, y),
  });
}
