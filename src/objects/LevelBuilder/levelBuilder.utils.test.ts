import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Events } from '../../lib/Events';
import '../../lib/Game';
import { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import type { LevelObjectState } from '../../lib/LevelStateManager/levelStateManager.types';
import { Vector2 } from '../../lib/Vector2';
import { Chest } from '../Chest';
import { Decoration } from '../Decoration';
import { Exit } from '../Exit';
import type { ExitData } from '../Exit/exit.types';
import { HERO_ENTERS_CELL, HERO_EXITS } from '../Hero/hero.constants';
import { CollectibleItem } from '../Item';
import { Npc } from '../Npc';
import type { LevelNpc, LevelObjects } from './levelBuilder.types';
import {
  createLevelObject,
  parseGridCoordinates,
  prepareLevelObject,
  resolveNpcSpawnPosition,
} from './levelBuilder.utils';

describe('createLevelObject', () => {
  beforeAll(() => {
    const resource = { image: new Image(), isLoaded: false };
    GameRegistry.assets.load({
      chest: { resource, hFrames: 2, vFrames: 1 },
      exit: { resource },
      items: { resource },
      shadow: { resource },
      npc: { resource },
      tileset: { resource, hFrames: 4, vFrames: 4, frameSize: new Vector2(8, 8), position: new Vector2(7, 9) },
    });
    GameRegistry.items.load({ potion: { itemKey: 'potion', name: 'Potion', type: 'consumable', frame: 0 } });
    GameRegistry.decorations.load({
      tree: { baseFrame: 10, size: { x: 2, y: 3 } },
      grass: { baseFrame: 5 },
      aboveSheet: { baseFrame: 2, size: { x: 2, y: 3 } },
      beyondSheet: { baseFrame: 18, size: { x: 2, y: 2 } },
      acrossRow: { baseFrame: 11, size: { x: 2, y: 2 } },
    });
    GameRegistry.chestStatuses.load({ closed: 0, open: 1 });
  });

  it.each([
    [{ type: 'CollectibleItem', id: 'item', x: -2, y: 3, itemKey: 'potion' }, CollectibleItem],
    [{ type: 'Chest', id: 'chest', x: -2, y: 3 }, Chest],
    [{ type: 'Npc', id: 'npc', x: -2, y: 3, npc: 'npc' }, Npc],
    [{ type: 'Decoration', id: 'tree', x: -2, y: 3, key: 'tree' }, Decoration],
    [{ type: 'Exit', id: 'exit', x: -2, y: 3, newLevelId: 'other', newHeroPosition: { x: 1, y: 1 } }, Exit],
  ] satisfies [LevelObjects, typeof CollectibleItem | typeof Chest | typeof Npc | typeof Decoration | typeof Exit][])(
    'constructs the correct object for $0.type',
    (config, expectedClass) => {
      const object = createLevelObject(config);
      expect(object).toBeInstanceOf(expectedClass);
      expect(object.id).toBe(config.id);
      expect(object.position).toMatchObject({ x: -32, y: 48 });
      object.destroy();
    },
  );

  it('uses the saved chest status when present', () => {
    const config = prepareLevelObject(
      { type: 'Chest', id: 'chest', x: 0, y: 0, status: 'closed' },
      { type: 'Chest', status: 'open' },
    );
    expect(config).toMatchObject({ type: 'Chest', status: 'open' });
  });

  it.each([
    [{ type: 'Chest', id: 'chest', x: 0, y: 0 }, { type: 'CollectibleItem' }],
    [
      { type: 'CollectibleItem', id: 'item', x: 0, y: 0, itemKey: 'potion' },
      { type: 'Chest', status: 'open' },
    ],
    [{ type: 'Decoration', id: 'tree', x: 0, y: 0, key: 'tree' }, { type: 'Chest' }],
  ] satisfies [LevelObjects, LevelObjectState][])(
    'rejects a saved state whose type differs from $0.type',
    (config, state) => {
      expect(() => prepareLevelObject(config, state)).toThrow('incompatible state type');
    },
  );

  it.each([
    [
      { type: 'Chest', id: 'chest', x: 0, y: 0 },
      { type: 'Chest', removed: true },
    ],
    [
      { type: 'CollectibleItem', id: 'item', x: 0, y: 0, itemKey: 'potion' },
      { type: 'CollectibleItem', removed: true },
    ],
  ] satisfies [LevelObjects, LevelObjectState][])('does not prepare a removed $0.type', (config, state) => {
    expect(prepareLevelObject(config, state)).toBeNull();
  });

  it('rejects a mismatched state even when marked removed', () => {
    expect(() =>
      prepareLevelObject({ type: 'Chest', id: 'chest', x: 0, y: 0 }, { type: 'CollectibleItem', removed: true }),
    ).toThrow('incompatible state type');
  });

  it('uses decoration size in cells for sprite dimensions and its vertical anchor', () => {
    const resource = GameRegistry.assets.get('tileset').resource;
    resource.isLoaded = true;
    const decoration = createLevelObject({ type: 'Decoration', id: 'tree', x: -2, y: 3, key: 'tree' });
    const drawImage = vi.fn();

    decoration.draw({ drawImage } as unknown as CanvasRenderingContext2D, 0, 0);

    expect(drawImage).toHaveBeenCalledWith(resource.image, 32, 0, 32, 48, -32, 16, 32, 48);
    decoration.destroy();
    resource.isLoaded = false;
  });

  it('uses the base frame directly for a single-cell decoration', () => {
    const resource = GameRegistry.assets.get('tileset').resource;
    resource.isLoaded = true;
    const decoration = createLevelObject({ type: 'Decoration', id: 'grass', x: 1, y: 2, key: 'grass' });
    const drawImage = vi.fn();

    decoration.draw({ drawImage } as unknown as CanvasRenderingContext2D, 0, 0);

    expect(drawImage).toHaveBeenCalledWith(resource.image, 16, 16, 16, 16, 16, 32, 16, 16);
    decoration.destroy();
    resource.isLoaded = false;
  });

  it.each(['aboveSheet', 'beyondSheet', 'acrossRow'])('rejects a decoration outside the tileset: %s', (key) => {
    expect(() => createLevelObject({ type: 'Decoration', id: key, x: 0, y: 0, key })).toThrow(
      'frame region is outside the tileset',
    );
  });

  it('converts the exit position and keeps its destination in grid cells', () => {
    const exit = createLevelObject({
      type: 'Exit',
      id: 'exit',
      x: -2,
      y: 3,
      newLevelId: 'other',
      newHeroPosition: { x: 1, y: -1 },
    });
    const listener = new GameObject({ id: 'listener' });
    const emitted: ExitData[] = [];
    Events.on<ExitData>(HERO_EXITS, listener, (data) => {
      emitted.push(data);
    });
    exit.ready();
    Events.emit(HERO_ENTERS_CELL, { x: -2, y: 3 });

    expect(exit.position).toMatchObject({ x: -32, y: 48 });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]?.newHeroPosition).toEqual({ x: 1, y: -1 });
    exit.destroy();
    listener.destroy();
  });

  it.each([null, { type: 'Chest' as const, removed: false }])(
    'preserves the configured chest status without a saved status: %j',
    (state) => {
      const config = prepareLevelObject({ type: 'Chest', id: 'chest', x: 0, y: 0, status: 'open' }, state);
      expect(config).toMatchObject({ type: 'Chest', status: 'open' });
    },
  );
});

describe('parseGridCoordinates', () => {
  it('parses valid grid coordinates', () => {
    expect(parseGridCoordinates('12,-3')).toEqual({ x: 12, y: -3 });
  });

  it.each(['1', 'x,2', '1,2.5'])('rejects invalid grid coordinates: %s', (coords) => {
    expect(() => parseGridCoordinates(coords)).toThrow(TypeError);
  });
});

describe('resolveNpcSpawnPosition', () => {
  const npc: LevelNpc = {
    type: 'Npc',
    id: 'patroller',
    npc: 'npc',
    x: 2,
    y: 3,
    behaviorConfig: [
      { type: 'stand', direction: 'up', duration: 100 },
      { type: 'walk', direction: 'right' },
      { type: 'stand', direction: 'down', duration: 100 },
      { type: 'walk', direction: 'down' },
    ],
  };

  it('starts on the next path cell and resumes behavior after that step', () => {
    const resolved = resolveNpcSpawnPosition(npc, { x: 2, y: 3 }, () => true);

    expect(resolved).toMatchObject({
      x: 3,
      y: 3,
      facingDirection: 'right',
      behaviorConfig: [
        { type: 'stand', direction: 'down', duration: 100 },
        { type: 'walk', direction: 'down' },
        { type: 'stand', direction: 'up', duration: 100 },
        { type: 'walk', direction: 'right' },
      ],
    });
    expect(npc.x).toBe(2);
    expect(npc.y).toBe(3);
  });

  it('leaves NPCs at their configured position when they do not overlap the hero', () => {
    expect(resolveNpcSpawnPosition(npc, { x: 0, y: 0 }, () => true)).toBe(npc);
  });

  it('fails explicitly when the next path cell is blocked', () => {
    expect(() => resolveNpcSpawnPosition(npc, { x: 2, y: 3 }, () => false)).toThrow(
      "cannot move from the hero's spawn cell to its next path cell (3,3)",
    );
  });

  it('fails explicitly when an overlapping NPC has no walk path', () => {
    const stationaryNpc: LevelNpc = { ...npc, behaviorConfig: [{ type: 'stand', direction: 'down' }] };

    expect(() => resolveNpcSpawnPosition(stationaryNpc, { x: 2, y: 3 }, () => true)).toThrow(
      "shares the hero's spawn cell and has no walk path",
    );
  });
});
