import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Events } from '../../lib/Events';
import '../../lib/Game';
import { GRID_SIZE } from '../../lib/Game/game.constants';
import { GameRegistry } from '../../lib/GameRegistry';
import { LevelStateManager } from '../../lib/LevelStateManager';
import { Chest } from '../Chest';
import { HERO_POSITION, HERO_REQUESTS_ACTION } from '../Hero/hero.constants';
import { CollectibleItem } from '../Item';
import { LevelBuilder } from './LevelBuilder';
import type { LevelMap } from './levelBuilder.types';

describe('LevelBuilder state restoration', () => {
  beforeAll(() => {
    const resource = { image: new Image(), isLoaded: false };
    GameRegistry.assets.load({
      chest: { resource, hFrames: 2, vFrames: 1 },
      hero: { resource },
      items: { resource },
      shadow: { resource },
    });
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
    GameRegistry.levels.load({ alpha: level, beta: { ...level, id: 'beta' } });
  });

  afterEach(() => {
    Events.clear();
    LevelStateManager.state = {};
  });

  it('restores opened chests and collected items without affecting other levels', () => {
    LevelStateManager.state = {};
    const firstVisit = new LevelBuilder({ id: 'alpha' });
    const chest = firstVisit.getFirstObjectAt(GRID_SIZE, 0);
    const item = firstVisit.getFirstObjectAt(2 * GRID_SIZE, 0);
    if (!(chest instanceof Chest) || !(item instanceof CollectibleItem)) {
      throw new Error('Expected the chest and collectible item');
    }

    firstVisit.ready();
    chest.ready();
    item.ready();
    Events.emit(HERO_REQUESTS_ACTION, { position: chest.position });
    Events.emit(HERO_POSITION, item.position);

    expect(chest.status).toBe('open');
    expect(LevelStateManager.getObjectState('alpha', 'chest')).toEqual({ status: 'open', removed: false });
    expect(LevelStateManager.getObjectState('alpha', 'item')).toEqual({ removed: true });

    const savedState = LevelStateManager.state;
    firstVisit.destroy();
    LevelStateManager.state = {};
    LevelStateManager.state = savedState;

    const restored = new LevelBuilder({ id: 'alpha' });
    const restoredChest = restored.getFirstObjectAt(GRID_SIZE, 0);
    expect(restoredChest).toBeInstanceOf(Chest);
    if (!(restoredChest instanceof Chest)) {
      throw new Error('Expected the restored chest');
    }
    expect(restoredChest.status).toBe('open');
    expect(restored.getFirstObjectAt(2 * GRID_SIZE, 0)).toBeNull();

    const otherLevel = new LevelBuilder({ id: 'beta' });
    const otherChest = otherLevel.getFirstObjectAt(GRID_SIZE, 0);
    expect(otherChest).toBeInstanceOf(Chest);
    if (!(otherChest instanceof Chest)) {
      throw new Error('Expected the other level chest');
    }
    expect(otherChest.status).toBe('closed');
    expect(otherLevel.getFirstObjectAt(2 * GRID_SIZE, 0)).toBeInstanceOf(CollectibleItem);

    restored.destroy();
    otherLevel.destroy();
  });
});
