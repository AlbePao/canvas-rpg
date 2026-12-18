// Loaded first to mirror the app's boot order: `Game` pulls in the whole object graph and resolves its circular imports
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LevelMap } from '../../objects/LevelBuilder/levelBuilder.types';
import '../Game';
import { IncrementalRegistry } from '../IncrementalRegistry';
import { GameLoader } from './GameLoader';
import type { ResourceFetcher } from './gameLoader.types';
import { LevelLoader } from './LevelLoader';

const LEVEL_IDS = ['a', 'b', 'c', 'd'];

// Level "a" leads to "b", "b" leads to "c" (and back to "a"), "c" and "d" are dead ends
const EXITS: Record<string, string[]> = { a: ['b'], b: ['c', 'a'], c: [], d: [] };

function createLevelJson(id: string): unknown {
  const exits = EXITS[id];

  if (!exits) {
    throw new Error(`No test exits configured for level "${id}"`);
  }

  return {
    id,
    heroDefaultPosition: { x: 0, y: 0 },
    walls: [],
    tiles: {},
    gameObjects: exits.map((newLevelId) => ({
      type: 'Exit',
      id: `${id}-to-${newLevelId}`,
      newLevelId,
      x: 1,
      y: 1,
      newHeroPosition: { x: 0, y: 0 },
    })),
  };
}

describe('LevelLoader', () => {
  let levels: IncrementalRegistry<LevelMap>;
  let fetchJson: ReturnType<typeof vi.fn<ResourceFetcher['fetchJson']>>;
  let loader: LevelLoader;

  beforeEach(() => {
    levels = new IncrementalRegistry<LevelMap>('Levels');
    fetchJson = vi.fn<ResourceFetcher['fetchJson']>((url) => {
      const id = /\/([^/]+)\.json$/.exec(url)?.[1] ?? '';
      return Promise.resolve(createLevelJson(id));
    });

    loader = new LevelLoader({ fetchJson }, levels);
    loader.initialize({
      assetKeys: ['npc'],
      decorationKeys: ['tree'],
      itemKeys: ['potion'],
      levelsIds: LEVEL_IDS,
      tileKeys: ['grass'],
    });
  });

  it('loads the requested level together with the levels reachable from its exits', async () => {
    await loader.loadLevelsFromTitleScreen(['a']);

    expect(levels.keys().sort()).toEqual(['a', 'b']);
  });

  it('fetches a level once even when it is requested concurrently', async () => {
    await Promise.all([loader.loadLevelsFromTitleScreen(['a', 'a']), loader.loadLevelsFromTitleScreen(['b'])]);

    const fetchedUrls = fetchJson.mock.calls.map(([url]) => url);
    expect(fetchedUrls.filter((url) => url.endsWith('/b.json'))).toHaveLength(1);
  });

  it('retains the current level, its exits and the level just left, dropping the others', async () => {
    await loader.loadLevelsFromTitleScreen(['a']);

    await loader.retainLevelNeighborhood('b', 'a');
    expect(levels.keys().sort()).toEqual(['a', 'b', 'c']);

    await loader.retainLevelNeighborhood('c', 'b');
    expect(levels.keys().sort()).toEqual(['b', 'c']);
  });

  it('rejects a level whose JSON id does not match the requested one', async () => {
    fetchJson.mockResolvedValueOnce(createLevelJson('d'));

    await expect(loader.loadLevelsFromTitleScreen(['a'])).rejects.toThrow('Level ID mismatch');
    expect(levels.has('a')).toBe(false);
  });

  it('rejects malformed level data', async () => {
    fetchJson.mockResolvedValueOnce({ id: 'a' });

    await expect(loader.loadLevelsFromTitleScreen(['a'])).rejects.toThrow();
  });

  it('rejects an unknown NPC asset before registering a level', async () => {
    fetchJson.mockResolvedValueOnce({
      id: 'a',
      heroDefaultPosition: { x: 0, y: 0 },
      walls: [],
      tiles: {},
      gameObjects: [{ type: 'Npc', id: 'npc1', x: 0, y: 0, npc: 'missing', interactionConfig: { content: [] } }],
    });

    await expect(loader.loadLevelsFromTitleScreen(['a'])).rejects.toThrow();
    expect(levels.has('a')).toBe(false);
  });

  it('rejects duplicate object ids before registering a level', async () => {
    fetchJson.mockResolvedValueOnce({
      id: 'a',
      heroDefaultPosition: { x: 0, y: 0 },
      walls: [],
      tiles: {},
      gameObjects: [
        { type: 'Decoration', id: 'duplicate', key: 'tree', x: 1, y: 1 },
        { type: 'Decoration', id: 'duplicate', key: 'tree', x: 2, y: 2 },
      ],
    });

    await expect(loader.loadLevelsFromTitleScreen(['a'])).rejects.toMatchObject({
      issues: [expect.objectContaining({ message: 'Duplicate object id in level "a": duplicate' })],
    });
    expect(levels.has('a')).toBe(false);
  });
});

describe('GameLoader level transitions', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('retains the destination and previous level, and propagates load failures', async () => {
    const retain = vi.spyOn(LevelLoader.prototype, 'retainLevelNeighborhood').mockResolvedValue(undefined);

    await GameLoader.retainLevelNeighborhood('b', 'a');
    expect(retain).toHaveBeenCalledWith('b', 'a');

    retain.mockRejectedValueOnce(new Error('Level load failed'));
    await expect(GameLoader.retainLevelNeighborhood('b', 'a')).rejects.toThrow('Level load failed');
  });
});
