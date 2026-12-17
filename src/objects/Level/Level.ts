import { pixelsToContainingCell } from '../../lib/Game/game.utils';
import { GameObject } from '../../lib/GameObject';
import type { GridUnits2D } from '../../lib/Vector2/vector2.types';
import { Hero } from '../Hero';
import { InteractiveObject } from '../InteractiveObject';
import { LevelTile } from '../LevelTile';
import type { Sprite } from '../Sprite';
import type { GridCoords, LevelConfig, Walls } from './level.types';
import { isSpaceFree } from './level.utils';

// This class can be used to create a new level or to instance a new level from a config passed to LevelBuilder
export class Level extends GameObject {
  private readonly _spatialGrid = new Map<GridCoords, Set<GameObject>>();
  private readonly _registeredCells = new Map<GameObject, GridCoords>();
  hero: Hero | null = null;
  heroStartPosition?: GridUnits2D;
  background: Sprite | null = null;
  readonly walls: Walls = new Set<GridCoords>();

  constructor(config: LevelConfig) {
    const { id } = config;

    super({
      id,
    });
  }

  override addChild(gameObject: GameObject): void {
    super.addChild(gameObject);
    if (!(gameObject instanceof LevelTile)) {
      this.registerPosition(pixelsToContainingCell(gameObject.position), gameObject);
    }

    if (gameObject instanceof Hero) {
      this.hero = gameObject;
    }
  }

  override removeChild(gameObject: GameObject): void {
    super.removeChild(gameObject);
    const key = this._registeredCells.get(gameObject);
    if (key !== undefined) {
      this._removePositionFromCell(key, gameObject);
    }
  }

  registerPosition(cell: GridUnits2D, gameObject: GameObject): void {
    const key: GridCoords = `${cell.x},${cell.y}`;
    const previousKey = this._registeredCells.get(gameObject);
    if (previousKey !== undefined && previousKey !== key) {
      this._removePositionFromCell(previousKey, gameObject);
    }

    if (!this._spatialGrid.has(key)) {
      this._spatialGrid.set(key, new Set());
    }
    this._spatialGrid.get(key)!.add(gameObject);
    this._registeredCells.set(gameObject, key);
  }

  unregisterPosition(position: GridUnits2D, gameObject: GameObject): void {
    const key: GridCoords = `${position.x},${position.y}`;
    this._removePositionFromCell(key, gameObject);
  }

  private _removePositionFromCell(key: GridCoords, gameObject: GameObject): void {
    const cell = this._spatialGrid.get(key);
    if (cell) {
      cell.delete(gameObject);

      if (cell.size === 0) {
        this._spatialGrid.delete(key);
      }
    }
    if (this._registeredCells.get(gameObject) === key) {
      this._registeredCells.delete(gameObject);
    }
  }

  updateObjectPosition(previous: GridUnits2D, next: GridUnits2D, gameObject: GameObject): void {
    this.unregisterPosition(previous, gameObject);
    this.registerPosition(next, gameObject);
  }

  getFirstObjectAt(position: GridUnits2D): GameObject | null {
    const key: GridCoords = `${position.x},${position.y}`;
    const cell = this._spatialGrid.get(key);

    if (!cell) {
      return null;
    }

    for (const gameObject of cell) {
      return gameObject;
    }

    return null;
  }

  getFirstInteractableAt(position: GridUnits2D): InteractiveObject | null {
    const cell = this._spatialGrid.get(`${position.x},${position.y}`);
    for (const object of cell ?? []) {
      if (object instanceof InteractiveObject && !(object instanceof Hero)) {
        return object;
      }
    }
    return null;
  }

  // A cell can be entered only if it's not a wall and no solid object occupies it
  isWalkable(position: GridUnits2D, ignore?: GameObject): boolean {
    return isSpaceFree(position, this.walls) && !this.hasSolidObjectAt(position, ignore);
  }

  hasSolidObjectAt(position: GridUnits2D, ignore?: GameObject): boolean {
    const key: GridCoords = `${position.x},${position.y}`;
    const cell = this._spatialGrid.get(key);

    if (!cell) {
      return false;
    }

    for (const gameObject of cell) {
      if (gameObject !== ignore && gameObject.isSolid) {
        return true;
      }
    }

    return false;
  }
}
