import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../Game';
import { GameRegistry } from '../GameRegistry';
import { BASE_RESOURCE_KEYS } from '../GameRegistry/gameRegistry.constants';
import { loadAssetResources } from './AssetLoader';
import { ConfigLoader } from './ConfigLoader';

vi.mock('./AssetLoader', () => ({ loadAssetResources: vi.fn() }));

const assets = Object.fromEntries(
  BASE_RESOURCE_KEYS.map((key) => [key, { src: `${key}.png`, hFrames: 2, vFrames: 2 }]),
);
const configs: Record<string, unknown> = {
  '/json/config/animations.json': { npc: {}, hero: {}, tiles: {} },
  '/json/config/arrowDirectionFrameMap.json': { left: 0, right: 1, up: 2, down: 3 },
  '/json/config/assets.json': { ...assets, npcScout: { src: 'npc.png' } },
  '/json/config/charsFrameMap.json': { A: { frame: 0, width: 5 } },
  '/json/config/chestStatusFrameMap.json': { open: 0, closed: 1 },
  '/json/config/decorationsFrameMap.json': { tree: { baseFrame: 0 } },
  '/json/config/items.json': { potion: { itemKey: 'potion', name: 'Potion', type: 'consumable', frame: 0 } },
  '/json/config/levelsIds.json': ['level1'],
  '/json/config/tilesFrameMap.json': { grass: 0 },
};

function createLoader(data: Record<string, unknown>): ConfigLoader {
  return new ConfigLoader({
    fetchJson: (url): Promise<unknown> => {
      if (!(url in data)) {
        throw new Error(`Unexpected config URL: ${url}`);
      }
      return Promise.resolve(data[url]);
    },
  });
}

describe('ConfigLoader', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects out-of-bounds frames before loading assets', async () => {
    const loader = createLoader({
      ...configs,
      '/json/config/items.json': { potion: { itemKey: 'potion', name: 'Potion', type: 'consumable', frame: 4 } },
    });
    await expect(loader.loadAll()).rejects.toThrow('Item "potion": frame 4 is out of bounds for asset "items"');
    expect(loadAssetResources).not.toHaveBeenCalled();
  });

  it('provides configured asset keys to level validation', async () => {
    vi.mocked(loadAssetResources).mockResolvedValue(new Map());
    let frameReads = 0;
    const animations = {
      npc: {},
      hero: {
        standDown: {
          duration: 100,
          frames: [
            {
              get time(): number {
                frameReads++;
                return 0;
              },
              frame: 3,
            },
          ],
        },
      },
      tiles: { grass: { duration: 100, frames: [{ time: 0, frame: 3 }] } },
    };
    const { levelSchemas } = await createLoader({ ...configs, '/json/config/animations.json': animations }).loadAll();

    expect(levelSchemas.assetKeys).toEqual([...BASE_RESOURCE_KEYS, 'npcScout']);
    expect(frameReads).toBe(1);
    expect(GameRegistry.getAnimationConfig('hero')?.['standDown']).toEqual({
      duration: 100,
      frames: [{ time: 0, frame: 3 }],
    });
  });

  it('rejects inconsistent item keys before loading assets', async () => {
    const loader = createLoader({
      ...configs,
      '/json/config/items.json': {
        potion: { itemKey: 'sword', name: 'Potion', type: 'consumable', frame: 0 },
        sword: { itemKey: 'sword', name: 'Sword', type: 'equipable', frame: 1 },
      },
    });

    await expect(loader.loadAll()).rejects.toMatchObject({
      issues: [
        {
          code: 'custom',
          path: ['potion', 'itemKey'],
          message: 'Item key "sword" does not match registry key "potion"',
        },
      ],
    });
    expect(loadAssetResources).not.toHaveBeenCalled();
  });

  it.each([
    ['hero', { npc: {}, hero: { standDown: { duration: 100, frames: [{ time: 0, frame: 4 }] } }, tiles: {} }, 'hero'],
    ['tile', { npc: {}, hero: {}, tiles: { grass: { duration: 100, frames: [{ time: 0, frame: 4 }] } } }, 'tileset'],
    [
      'negative',
      { npc: {}, hero: {}, tiles: { grass: { duration: 100, frames: [{ time: 0, frame: -1 }] } } },
      'tileset',
    ],
  ])('rejects an out-of-bounds %s animation before loading assets', async (_name, animations, asset) => {
    const loader = createLoader({ ...configs, '/json/config/animations.json': animations });

    await expect(loader.loadAll()).rejects.toThrow(`out of bounds for asset "${asset}"`);
    expect(loadAssetResources).not.toHaveBeenCalled();
  });
});
