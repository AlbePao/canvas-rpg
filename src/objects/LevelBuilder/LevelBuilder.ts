import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { objectKeys } from '../../lib/Game/game.utils';
import type { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { Inventory } from '../../lib/Inventory';
import { LevelStateManager } from '../../lib/LevelStateManager';
import type { LevelObjectState } from '../../lib/LevelStateManager/levelStateManager.types';
import { GameLoader } from '../../lib/Loaders';
import { ScreenTransition } from '../../lib/ScreenTransition';
import { Vector2 } from '../../lib/Vector2';
import type { GridUnits2D } from '../../lib/Vector2/vector2.types';
import type { Chest } from '../Chest';
import type { ExitData } from '../Exit/exit.types';
import { Hero } from '../Hero';
import { HERO_COLLECTS_ITEM, HERO_EXITS, HERO_OPENS_CHEST } from '../Hero/hero.constants';
import type { CollectibleItemData } from '../Item/item.types';
import { Level } from '../Level/Level';
import { CHANGE_LEVEL } from '../Level/level.constants';
import { LevelTile } from '../LevelTile';
import { Sprite } from '../Sprite';
import type { LevelBuilderConfig, LevelObjects } from './levelBuilder.types';
import {
  createLevelObject,
  parseGridCoordinates,
  prepareLevelObject,
  resolveNpcSpawnPosition,
} from './levelBuilder.utils';

export class LevelBuilder extends Level {
  private _isTransitioning = false;

  constructor(config: LevelBuilderConfig) {
    const { levels, assets } = GameRegistry;
    const level = levels.get(config.id);

    if (!level) {
      throw new DOMException(`LevelBuilder: level "${config.id}" not found in GameRegistry`, 'NotFoundError');
    }

    const { id, background, heroDefaultPosition, tiles, walls, gameObjects } = level;

    super({
      id,
    });

    if (background) {
      const { hFrames, vFrames, frameSize, position, resource } = assets.get(background.resource);
      const { containerSizes } = Game;

      this.background = new Sprite({
        id: `${id}-background-sprite`,
        resource,
        frameSize: frameSize
          ? new Vector2(frameSize.x, frameSize.y)
          : new Vector2(containerSizes.canvasWidth, containerSizes.canvasHeight),
        hFrames,
        vFrames,
        position,
      });
    }

    // Add tiles
    for (const coords of objectKeys(tiles)) {
      const tileName = tiles[coords];

      if (tileName === undefined) {
        throw new TypeError(`LevelBuilder: missing tile data for coordinates "${coords}"`);
      }

      if (tileName === null) {
        continue;
      }

      const worldTileSprite = new LevelTile({
        id: `${id}-world-tile-${coords}`,
        tileName,
        ...parseGridCoordinates(coords),
      });

      worldTileSprite.drawLayer = 'floor';
      this.addChild(worldTileSprite);
    }

    // Add walls
    for (const wallCoords of walls) {
      const { x, y } = parseGridCoordinates(wallCoords);
      this.walls.add(`${x},${y}`);
    }

    const { heroStartPosition = heroDefaultPosition, heroFacingDirection } = config;
    this.heroStartPosition = heroStartPosition;

    // Add game objects
    for (const gameObject of gameObjects) {
      const objectState = LevelStateManager.getObjectState(this.id, gameObject.id);
      const object = this._createLevelObject(gameObject, objectState, heroStartPosition);

      if (object) {
        this.addChild(object);
      }
    }

    // Add hero
    const hero = new Hero({
      id: `${id}-hero`,
      ...this.heroStartPosition,
      facingDirection: heroFacingDirection,
    });
    this.addChild(hero);
  }

  override ready(): void {
    Events.on<CollectibleItemData>(HERO_COLLECTS_ITEM, this, ({ id, itemKey }) => {
      // Add collected item to inventory list
      Inventory.add(itemKey);
      // Update level item status
      LevelStateManager.setObjectState(this.id, id, { type: 'CollectibleItem', removed: true });
    });

    Events.on<Chest>(HERO_OPENS_CHEST, this, ({ id, removeAfterLoot, status }) => {
      // Update level chest status
      LevelStateManager.setObjectState(this.id, id, {
        type: 'Chest',
        removed: removeAfterLoot,
        status,
      });
    });

    Events.on<ExitData>(HERO_EXITS, this, ({ newLevelId, newHeroPosition }) => {
      if (this._isTransitioning) {
        return;
      }

      this._isTransitioning = true;
      this._transitionToLevel(newLevelId, newHeroPosition);
    });
  }

  private _transitionToLevel(newLevelId: string, newHeroPosition: GridUnits2D): void {
    new ScreenTransition(async () => {
      try {
        await GameLoader.prepareLevelTransition(this.id, newLevelId);
        Events.emit<Level>(
          CHANGE_LEVEL,
          new LevelBuilder({
            id: newLevelId,
            heroStartPosition: newHeroPosition,
          }),
        );
      } catch (error) {
        this._isTransitioning = false;
        throw error;
      }
    });
  }

  private _createLevelObject(
    gameObject: LevelObjects,
    objectState: LevelObjectState | null,
    heroStartPosition: GridUnits2D,
  ): GameObject | null {
    const prepared = prepareLevelObject(gameObject, objectState);

    if (!prepared) {
      return null;
    }

    if (prepared.type === 'Npc') {
      const resolvedNpc = resolveNpcSpawnPosition(prepared, heroStartPosition, (cell) => this.isWalkable(cell));
      return createLevelObject(resolvedNpc);
    }

    return createLevelObject(prepared);
  }
}
