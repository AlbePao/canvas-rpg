import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { neighborCell, pixelsToGridCellExact, pixelsToGridCellIfAligned } from '../../lib/Game/game.utils';
import { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { DIRECTION_TAP } from '../../lib/Input/input.constants';
import { userPressEnterKeys } from '../../lib/Input/input.utils';
import { Vector2 } from '../../lib/Vector2';
import type { GridUnits2D } from '../../lib/Vector2/vector2.types';
import type { Directions } from '../../types/directions';
import type { CollectibleItemData } from '../Item/item.types';
import { createItemSprite } from '../Item/item.utils';
import { MovableObject } from '../MovableObject';
import { moveTowards } from '../MovableObject/movableObject.utils';
import { Sprite } from '../Sprite';
import { HERO_COLLECTS_ITEM, HERO_ENTERS_CELL, HERO_POSITION, HERO_REQUESTS_ACTION } from './hero.constants';
import type { HeroConfig } from './hero.types';

export class Hero extends MovableObject {
  protected readonly body: Sprite;
  private _lastX?: number;
  private _lastY?: number;
  private _itemCollectTime = 0;
  private _itemCollectShell: GameObject | null = null;
  private _lastReachedCell: GridUnits2D;
  private _lastEmittedCell?: GridUnits2D;

  get gridCoords(): GridUnits2D {
    return { ...this._lastReachedCell };
  }

  constructor(config: HeroConfig) {
    super(config);

    const { id } = config;

    this._lastReachedCell = pixelsToGridCellExact(this.position);

    // Opt into being solid
    this.isSolid = true;

    // Shadow under feet is separated from body to stay in place when hero is doing some actions, like walking or jumping
    this.addChild(this.createShadowSprite(`${id}-hero-shadow-sprite`));

    const { hFrames, vFrames, frameSize, position, resource } = GameRegistry.assets.get('hero');

    this.body = new Sprite({
      id: `${id}-hero-body-sprite`,
      resource,
      frameSize,
      hFrames,
      vFrames,
      position,
      animations: this.createAnimations(GameRegistry.getAnimationConfig('hero')),
    });
    this.addChild(this.body);
  }

  override ready(): void {
    super.ready();

    // React to collecting an item
    Events.on<CollectibleItemData>(HERO_COLLECTS_ITEM, this, (data) => {
      this._onCollectItem(data);
    });

    // Turn to face direction when player taps a direction key without holding
    Events.on<Directions>(DIRECTION_TAP, this, (direction) => {
      if (this.isLocked) {
        return;
      }

      this.changeFacingDirection(direction);
    });
  }

  override step(delta: number): void {
    // Don't do anything when locked
    if (this.isLocked) {
      return;
    }

    // Lock movement if celebrating an item collect
    if (this._itemCollectTime > 0) {
      this._workOnItemCollect(delta);
      return;
    }

    // Check for input
    if (userPressEnterKeys()) {
      const currentCell = pixelsToGridCellIfAligned(this.position);
      if (currentCell) {
        const object = Game.level?.getFirstInteractableAt(neighborCell(currentCell, this.facingDirection));
        if (object) {
          Events.emit<GameObject>(HERO_REQUESTS_ACTION, object);
        }
      }
    }

    const distance = moveTowards(this, this.destinationPosition, this.walkingSpeed);
    const cell = pixelsToGridCellIfAligned(this.position);

    // Attempt to move again if the hero is at his position
    if (distance === 0) {
      if (cell) {
        this._lastReachedCell = cell;
      }
      this.tryMove();
    }

    this._tryEmitPosition(cell);
  }

  private _tryEmitPosition(cell: GridUnits2D | null): void {
    if (this._lastX === this.position.x && this._lastY === this.position.y) {
      return;
    }

    this._lastX = this.position.x;
    this._lastY = this.position.y;

    Events.emit<Vector2>(HERO_POSITION, this.position);

    if (cell && (cell.x !== this._lastEmittedCell?.x || cell.y !== this._lastEmittedCell.y)) {
      this._lastEmittedCell = cell;
      Events.emit<GridUnits2D>(HERO_ENTERS_CELL, cell);
    }
  }

  protected tryMove(): void {
    const {
      input: { direction },
      level,
    } = Game;

    if (!direction) {
      this.changeFacingDirection(this.facingDirection);
      return;
    }

    const nextCell = this.prepareWalkingStep(direction);
    if (level?.isWalkable(nextCell)) {
      this.walkToCell(nextCell);
    }
  }

  private _onCollectItem(data: CollectibleItemData): void {
    const { frame, position, skipCollectAnimation } = data;

    // If the item has requested to skip the collect animation, just move there without any celebration
    if (skipCollectAnimation) {
      return;
    }

    // Make sure we land right on the item
    const targetPosition = position ?? this.position;
    this.setNewDestination(targetPosition.x, targetPosition.y);

    // Start the collect animation
    this._itemCollectTime = 500; // ms
    this._itemCollectShell = new GameObject({ id: `${this.id}-item-collect-shell` });
    this._itemCollectShell.addChild(createItemSprite(`${this.id}-item-collect-sprite`, frame, new Vector2(0, -36)));
    this.addChild(this._itemCollectShell);
  }

  private _workOnItemCollect(delta: number): void {
    this._itemCollectTime -= delta;
    this.body.animations?.play('collectDown');

    if (this._itemCollectTime <= 0) {
      this._itemCollectShell?.destroy();
    }
  }
}
