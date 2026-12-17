import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { GRID_SIZE } from '../../lib/Game/game.constants';
import { GameObject } from '../../lib/GameObject';
import type { Vector2 } from '../../lib/Vector2';
import type { PixelUnits2D } from '../../lib/Vector2/vector2.types';
import { HERO_POSITION } from '../Hero/hero.constants';
import type { Level } from '../Level';
import { CHANGE_LEVEL } from '../Level/level.constants';

export class Camera extends GameObject {
  constructor() {
    super({
      id: 'camera',
    });

    Events.on<Vector2>(HERO_POSITION, this, (heroPosition) => {
      this._centerPositionOnTarget(heroPosition);
    });

    Events.on<Level>(CHANGE_LEVEL, this, ({ hero }) => {
      if (hero) {
        this._centerPositionOnTarget(hero.position);
      }
    });
  }

  private _centerPositionOnTarget(position: PixelUnits2D): void {
    // Create a new position based on the incoming position
    const personHalf = GRID_SIZE / 2;
    const { canvasWidth, canvasHeight } = Game.containerSizes;
    const halfWidth = -personHalf + canvasWidth / 2;
    const halfHeight = -personHalf + canvasHeight / 2;
    // Reuse existing Vector2, just update x/y
    this.position.x = -position.x + halfWidth;
    this.position.y = -position.y + halfHeight;
  }
}
