import { beforeAll, describe, expect, it } from 'vitest';
import '../../lib/Game';
import { GameRegistry } from '../../lib/GameRegistry';
import { Chest } from '../Chest';
import { Decoration } from '../Decoration';
import { Exit } from '../Exit';
import { CollectibleItem } from '../Item';
import { Npc } from '../Npc';
import type { LevelObjects } from './levelBuilder.types';
import { createLevelObject, parseGridCoordinates } from './levelBuilder.utils';

describe('createLevelObject', () => {
  beforeAll(() => {
    const resource = { image: new Image(), isLoaded: false };
    GameRegistry.assets.load({
      chest: { resource, hFrames: 2, vFrames: 1 },
      exit: { resource },
      items: { resource },
      shadow: { resource },
      npc: { resource },
      tileset: { resource },
    });
    GameRegistry.items.load({ potion: { itemKey: 'potion', name: 'Potion', type: 'consumable', frame: 0 } });
    GameRegistry.decorations.load({ tree: { baseFrame: 0 } });
    GameRegistry.chestStatuses.load({ closed: 0, open: 1 });
  });

  it.each([
    [{ type: 'CollectibleItem', id: 'item', itemKey: 'potion' }, CollectibleItem],
    [{ type: 'Chest', id: 'chest' }, Chest],
    [{ type: 'Npc', id: 'npc', npc: 'npc' }, Npc],
    [{ type: 'Decoration', id: 'tree', key: 'tree' }, Decoration],
    [{ type: 'Exit', id: 'exit', newLevelId: 'other', newHeroPosition: { x: 1, y: 1 } }, Exit],
  ] satisfies [LevelObjects, typeof CollectibleItem | typeof Chest | typeof Npc | typeof Decoration | typeof Exit][])(
    'constructs the correct object for $0.type',
    (config, expectedClass) => {
      const object = createLevelObject(config, null);
      expect(object).toBeInstanceOf(expectedClass);
      expect(object.id).toBe(config.id);
      object.destroy();
    },
  );

  it('uses the saved chest status when present', () => {
    const chest = createLevelObject({ type: 'Chest', id: 'chest', status: 'closed' }, { status: 'open' });
    expect(chest).toBeInstanceOf(Chest);
    if (!(chest instanceof Chest)) {
      throw new Error('Expected a chest');
    }
    expect(chest.status).toBe('open');
    chest.destroy();
  });

  it.each([null, { removed: false }])('preserves the configured chest status without a saved status: %j', (state) => {
    const chest = createLevelObject({ type: 'Chest', id: 'chest', status: 'open' }, state);
    expect(chest).toBeInstanceOf(Chest);
    if (!(chest instanceof Chest)) {
      throw new Error('Expected a chest');
    }
    expect(chest.status).toBe('open');
    chest.destroy();
  });
});

describe('parseGridCoordinates', () => {
  it('parses valid grid coordinates', () => {
    expect(parseGridCoordinates('12,-3')).toEqual([12, -3]);
  });

  it.each(['1', 'x,2', '1,2.5'])('rejects invalid grid coordinates: %s', (coords) => {
    expect(() => parseGridCoordinates(coords)).toThrow(TypeError);
  });
});
