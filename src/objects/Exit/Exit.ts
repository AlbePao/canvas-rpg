import { Events } from '../../lib/Events';
import { pixelsToGridCellExact } from '../../lib/Game/game.utils';
import { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import type { GridUnits2D } from '../../lib/Vector2/vector2.types';
import { HERO_ENTERS_CELL, HERO_EXITS } from '../Hero/hero.constants';
import { Sprite } from '../Sprite';
import type { ExitConfig, ExitData } from './exit.types';

export class Exit extends GameObject {
  private readonly _exitData: ExitData;

  constructor(config: ExitConfig) {
    super(config);

    const { id, newHeroPosition, newLevelId } = config;
    const { hFrames, vFrames, frameSize, position, resource } = GameRegistry.assets.get('exit');

    const exit = new Sprite({
      id: `${id}-exit-sprite`,
      resource,
      frameSize,
      hFrames,
      vFrames,
      position,
    });
    this.addChild(exit);

    this.drawLayer = 'floor';

    this._exitData = {
      id,
      position: this.position,
      newLevelId,
      newHeroPosition,
    };
  }

  override ready(): void {
    const exitCell = pixelsToGridCellExact(this.position);
    Events.on<GridUnits2D>(HERO_ENTERS_CELL, this, (cell) => {
      if (cell.x === exitCell.x && cell.y === exitCell.y) {
        Events.emit<ExitData>(HERO_EXITS, this._exitData);
      }
    });
  }
}
