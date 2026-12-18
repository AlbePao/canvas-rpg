import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Events } from '../../lib/Events';
import '../../lib/Game';
import { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { LevelStateManager } from '../../lib/LevelStateManager';
import { loadTestImage } from '../../test/assetFixtures';
import { Chest } from '../Chest';
import { HERO_ENTERS_CELL, HERO_REQUESTS_ACTION } from '../Hero/hero.constants';
import { CollectibleItem } from '../Item';
import { LevelTile } from '../LevelTile';
import { Npc } from '../Npc';
import { LevelBuilder } from './LevelBuilder';
import type { LevelMap } from './levelBuilder.types';

describe('LevelBuilder state restoration', () => {
  beforeAll(async () => {
    const resource = await loadTestImage();
    GameRegistry.assets.load({
      chest: { resource, hFrames: 2, vFrames: 1 },
      hero: { resource },
      items: { resource },
      npc: { resource },
      shadow: { resource },
      tileset: { resource },
    });
    GameRegistry.tiles.load({ grass: 0 });
    GameRegistry.chestStatuses.load({ closed: 0, open: 1 });
    GameRegistry.items.load({ potion: { itemKey: 'potion', name: 'Potion', type: 'consumable', frame: 0 } });

    const level: LevelMap = {
      id: 'alpha',
      heroDefaultPosition: { x: 0, y: 0 },
      gameObjects: [
        {
          type: 'Chest',
          id: 'chest',
          x: 1,
          y: 0,
          interactionConfig: { content: [{ text: [], itemKey: 'potion' }] },
        },
        { type: 'CollectibleItem', id: 'item', x: 2, y: 0, itemKey: 'potion' },
      ],
      tiles: {},
      walls: [],
    };
    GameRegistry.levels.load({
      alpha: level,
      beta: { ...level, id: 'beta' },
      gamma: {
        ...level,
        id: 'gamma',
        tiles: { '0,0': 'grass', '-1,2': 'grass' },
        walls: ['-1,2'],
        gameObjects: [{ ...level.gameObjects[0]!, x: 0, y: 0 }],
      },
      'npc-conflict': {
        ...level,
        id: 'npc-conflict',
        heroDefaultPosition: { x: 1, y: 0 },
        gameObjects: [
          {
            type: 'Npc',
            id: 'patroller',
            npc: 'npc',
            x: 1,
            y: 0,
            behaviorConfig: [
              { type: 'stand', direction: 'up', duration: 100 },
              { type: 'walk', direction: 'right' },
              { type: 'stand', direction: 'down', duration: 100 },
              { type: 'walk', direction: 'down' },
            ],
          },
        ],
      },
    });
  });

  afterEach(() => {
    Events.clear();
    LevelStateManager.state = {};
  });

  it('restores opened chests and collected items without affecting other levels', () => {
    LevelStateManager.state = {};
    const firstVisit = new LevelBuilder({ id: 'alpha' });
    const chest = firstVisit.getFirstObjectAt({ x: 1, y: 0 });
    const item = firstVisit.getFirstObjectAt({ x: 2, y: 0 });
    if (!(chest instanceof Chest) || !(item instanceof CollectibleItem)) {
      throw new Error('Expected the chest and collectible item');
    }
    expect(chest.position).toMatchObject({ x: 16, y: 0 });
    expect(item.position).toMatchObject({ x: 32, y: 0 });

    firstVisit.ready();
    chest.ready();
    item.ready();
    const otherObject = new GameObject({ id: 'overlapping-object', x: 1, y: 0 });
    Events.emit<GameObject>(HERO_REQUESTS_ACTION, otherObject);
    expect(chest.status).toBe('closed');
    Events.emit<GameObject>(HERO_REQUESTS_ACTION, chest);
    expect(LevelStateManager.state['alpha']).toEqual({ chest: { type: 'Chest', status: 'open', removed: false } });
    otherObject.destroy();
    Events.emit(HERO_ENTERS_CELL, { x: 2, y: 0 });

    expect(chest.status).toBe('open');
    expect(LevelStateManager.getObjectState('alpha', 'chest')).toEqual({
      type: 'Chest',
      status: 'open',
      removed: false,
    });
    expect(LevelStateManager.getObjectState('alpha', 'item')).toEqual({ type: 'CollectibleItem', removed: true });

    const savedState = LevelStateManager.state;
    firstVisit.destroy();
    LevelStateManager.state = {};
    LevelStateManager.state = savedState;

    const restored = new LevelBuilder({ id: 'alpha' });
    const restoredChest = restored.getFirstObjectAt({ x: 1, y: 0 });
    expect(restoredChest).toBeInstanceOf(Chest);
    if (!(restoredChest instanceof Chest)) {
      throw new Error('Expected the restored chest');
    }
    expect(restoredChest.status).toBe('open');
    expect(restored.getFirstObjectAt({ x: 2, y: 0 })).toBeNull();

    const otherLevel = new LevelBuilder({ id: 'beta' });
    const otherChest = otherLevel.getFirstObjectAt({ x: 1, y: 0 });
    expect(otherChest).toBeInstanceOf(Chest);
    if (!(otherChest instanceof Chest)) {
      throw new Error('Expected the other level chest');
    }
    expect(otherChest.status).toBe('closed');
    expect(otherLevel.getFirstObjectAt({ x: 2, y: 0 })).toBeInstanceOf(CollectibleItem);

    restored.destroy();
    otherLevel.destroy();
  });

  it('rejects mismatched saved object types before applying removal', () => {
    LevelStateManager.setObjectState('alpha', 'chest', { type: 'CollectibleItem', removed: true });

    expect(() => new LevelBuilder({ id: 'alpha' })).toThrow('incompatible state type for object "chest"');
  });

  it('rejects mismatched saved object types when constructing an object', () => {
    LevelStateManager.setObjectState('alpha', 'chest', { type: 'CollectibleItem', removed: false });

    expect(() => new LevelBuilder({ id: 'alpha' })).toThrow('incompatible state type for object "chest"');
  });

  it('rejects a mismatched NPC state before resolving its spawn position', () => {
    LevelStateManager.setObjectState('npc-conflict', 'patroller', { type: 'Chest', removed: true });

    expect(() => new LevelBuilder({ id: 'npc-conflict' })).toThrow('incompatible state type for object "patroller"');
  });

  it('restores a removed NPC and allows it to appear again on a later visit', () => {
    LevelStateManager.setObjectState('npc-conflict', 'patroller', { type: 'Npc', removed: true });
    const savedState = LevelStateManager.state;
    LevelStateManager.state = {};
    LevelStateManager.state = savedState;

    const withoutNpc = new LevelBuilder({ id: 'npc-conflict' });
    expect(withoutNpc.getFirstObjectAt({ x: 2, y: 0 })).toBeNull();
    withoutNpc.destroy();

    LevelStateManager.setObjectState('npc-conflict', 'patroller', { type: 'Npc', removed: false });
    const withNpc = new LevelBuilder({ id: 'npc-conflict' });
    expect(withNpc.getFirstObjectAt({ x: 2, y: 0 })).toBeInstanceOf(Npc);
    withNpc.destroy();
  });

  it('indexes objects and walls in cells without letting floor tiles hide interactions', () => {
    const level = new LevelBuilder({ id: 'gamma' });
    expect(level.getFirstInteractableAt({ x: 0, y: 0 })).toBeInstanceOf(Chest);
    expect(level.isWalkable({ x: -1, y: 2 })).toBe(false);
    expect(level.getFirstObjectAt({ x: -1, y: 2 })).toBeNull();
    level.destroy();
  });

  it('converts hero and tile positions from cells to pixels', () => {
    const drawTiles = vi.spyOn(LevelTile.prototype, 'draw');
    const level = new LevelBuilder({ id: 'gamma', heroStartPosition: { x: -2, y: 3 } });

    expect(level.hero?.position).toMatchObject({ x: -32, y: 48 });
    const drawImage: CanvasRenderingContext2D['drawImage'] = vi.fn();
    level.draw({ drawImage } as CanvasRenderingContext2D, 0, 0);
    const tilePositions = drawTiles.mock.instances.map((tile) => {
      if (!(tile instanceof LevelTile)) {
        throw new TypeError('Expected a level tile');
      }
      return tile.position;
    });
    expect(tilePositions).toMatchObject([
      { x: 0, y: 0 },
      { x: -16, y: 32 },
    ]);

    level.destroy();
    drawTiles.mockRestore();
  });

  it('moves an NPC that overlaps the hero spawn to its next path cell', () => {
    const level = new LevelBuilder({ id: 'npc-conflict' });
    const npc = level.getFirstObjectAt({ x: 2, y: 0 });

    expect(level.hero?.position).toMatchObject({ x: 16, y: 0 });
    expect(npc).toBeInstanceOf(Npc);
    expect(level.getFirstObjectAt({ x: 1, y: 0 })).toBe(level.hero);
    level.destroy();
  });
});
