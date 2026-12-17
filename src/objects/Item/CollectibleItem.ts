import { Events } from '../../lib/Events';
import { pixelsToGridCellExact } from '../../lib/Game/game.utils';
import { GameRegistry } from '../../lib/GameRegistry';
import type { GridUnits2D } from '../../lib/Vector2/vector2.types';
import { HERO_COLLECTS_ITEM, HERO_ENTERS_CELL } from '../Hero/hero.constants';
import { Item } from './Item';
import type { CollectibleItemConfig, CollectibleItemData } from './item.types';

export class CollectibleItem extends Item {
  readonly data: CollectibleItemData;

  constructor(config: CollectibleItemConfig) {
    super(config);

    const { id, itemKey, skipCollectAnimation = false } = config;
    const { frame } = GameRegistry.items.get(itemKey);

    this.data = {
      id,
      itemKey,
      frame,
      position: this.position,
      skipCollectAnimation,
    };
  }

  override ready(): void {
    const itemCell = pixelsToGridCellExact(this.position);
    Events.on<GridUnits2D>(HERO_ENTERS_CELL, this, (cell) => {
      if (cell.x === itemCell.x && cell.y === itemCell.y) {
        this.onCollideWithHero();
      }
    });
  }

  protected onCollideWithHero(): void {
    // Remove this instance from the scene
    this.destroy();

    // Alert other things that we collected an item
    Events.emit<CollectibleItemData>(HERO_COLLECTS_ITEM, this.data);
  }
}
