import { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { Sprite } from '../Sprite';
import type { LevelTileConfig } from './levelTile.types';

// TODO: implement hero behavior when is stepping on the tile
export class LevelTile extends GameObject {
  constructor(config: LevelTileConfig) {
    super(config);

    const { id, tileName } = config;
    const { assets, tiles } = GameRegistry;
    const body = Sprite.fromAsset(assets.get('tileset'), {
      id,
      position: undefined, // Map tiles are aligned to the grid, regardless of the tileset offset.
      frame: tiles.get(tileName),
      animations: this.createAnimations(GameRegistry.getAnimationConfig('tiles', tileName)),
    });
    this.addChild(body);
  }
}
