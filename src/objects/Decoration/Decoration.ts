import { GRID_SIZE } from '../../lib/Game/game.constants';
import { gridUnitsToPixels } from '../../lib/Game/game.utils';
import { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { Vector2 } from '../../lib/Vector2';
import { Sprite } from '../Sprite';
import type { DecorationConfig } from './decoration.types';

export class Decoration extends GameObject {
  constructor(config: DecorationConfig) {
    const { id, key, isSolid = false, drawLayer = null, x = 0, y = 0 } = config;

    super({
      id,
      x,
      y,
    });

    this.isSolid = isSolid;

    const { decorations, assets } = GameRegistry;
    const { baseFrame, size } = decorations.get(key);
    const { hFrames = 1, vFrames, resource } = assets.get('tileset');
    const width = size?.x ?? 1;
    const height = size?.y ?? 1;
    const firstFrame = baseFrame - (height - 1) * hFrames;

    if (
      firstFrame < 0 ||
      (vFrames !== undefined && baseFrame >= hFrames * vFrames) ||
      (baseFrame % hFrames) + width > hFrames
    ) {
      throw new RangeError(`Decoration "${key}": frame region is outside the tileset`);
    }

    const body = new Sprite({
      id,
      resource,
      frameSize: new Vector2(gridUnitsToPixels(width), gridUnitsToPixels(height)),
      frameOriginSize: new Vector2(GRID_SIZE, GRID_SIZE),
      hFrames,
      vFrames,
      frame: firstFrame,
      // Anchor `x`/`y` to the decoration's bottom row (its "feet"), extending the
      // artwork upward for decorations taller than 1 cell. Keeps Y-sorting and
      // collision (both based on this GameObject's own position) at ground level.
      position: new Vector2(0, gridUnitsToPixels(1 - height)),
    });
    this.addChild(body);

    // Mark decorations to render on top or bottom of characters
    this.drawLayer = drawLayer;
  }
}
