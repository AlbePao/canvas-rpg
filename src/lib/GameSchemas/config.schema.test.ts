import { describe, expect, it } from 'vitest';
import { validateAnimationFrames } from '../Animations/animations.utils';
import { BASE_RESOURCE_KEYS } from '../GameRegistry/gameRegistry.constants';
import {
  createAssetsSchema,
  createDecorationsFrameMapSchema,
  createItemsRegistrySchema,
  createTilesFrameMapSchema,
  validateConfigFrames,
} from './config.schema';

describe('config schema key extraction', () => {
  it('validates animation frames without inventing a vertical frame count', () => {
    const animation = { walk: { duration: 100, frames: [{ time: 0, frame: 10 }] } };

    expect(() => {
      validateAnimationFrames('npc', { hFrames: 2 }, animation);
    }).not.toThrow();
    expect(() => {
      validateAnimationFrames('npc', { hFrames: 2, vFrames: 5 }, animation);
    }).toThrow('Animation "walk": frame 10 is out of bounds for asset "npc"');
  });

  it('rejects item keys that refer to a different registered item', () => {
    const data = {
      potion: { itemKey: 'sword', name: 'Potion', type: 'consumable', frame: 0 },
      sword: { itemKey: 'sword', name: 'Sword', type: 'equipable', frame: 1 },
    };
    const schema = createItemsRegistrySchema(data).schema;
    const result = schema.safeParse(data);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['potion', 'itemKey']);
    }
    expect(schema.safeParse({ ...data, potion: { ...data.potion, itemKey: 'potion' } }).success).toBe(true);
  });

  it('returns the validated schema and its keys', () => {
    const data = { tree: { baseFrame: 1 }, rock: { baseFrame: 2 } };
    const { schema, keys } = createDecorationsFrameMapSchema(data);

    expect(keys).toEqual(['tree', 'rock']);
    expect(schema.parse(data)).toEqual(data);
  });

  describe('config frame references', () => {
    const assets = {
      items: { src: 'items.png', hFrames: 2, vFrames: 2 },
      tileset: { src: 'tileset.png', hFrames: 2, vFrames: 2 },
      font: { src: 'font.png', hFrames: 2, vFrames: 2 },
    };
    const items = { potion: { itemKey: 'potion', name: 'Potion', type: 'consumable' as const, frame: 3 } };
    const tiles = { grass: 3 };
    const chars = { A: { frame: 3, width: 5 } };

    it('accepts frames within their sprite sheets', () => {
      expect(() => {
        validateConfigFrames(assets, items, tiles, chars);
      }).not.toThrow();
    });

    it.each([
      ['item', { potion: { ...items.potion, frame: 4 } }, tiles, chars, 'Item "potion"'],
      ['tile', items, { grass: 4 }, chars, 'Tile "grass"'],
      ['character', items, tiles, { A: { ...chars.A, frame: 4 } }, 'Character "A"'],
      ['negative frame', items, { grass: -1 }, chars, 'Tile "grass"'],
    ])('rejects an invalid %s frame', (_name, testItems, testTiles, testChars, message) => {
      expect(() => {
        validateConfigFrames(assets, testItems, testTiles, testChars);
      }).toThrow(message);
    });

    it('does not impose an upper bound when vFrames is absent', () => {
      const unboundedAssets = { ...assets, tileset: { src: 'tileset.png', hFrames: 2 } };
      expect(() => {
        validateConfigFrames(unboundedAssets, items, { grass: 100 }, chars);
      }).not.toThrow();
    });

    it('uses one horizontal frame when hFrames is absent', () => {
      const defaultWidthAssets = { ...assets, tileset: { src: 'tileset.png', vFrames: 2 } };
      expect(() => {
        validateConfigFrames(defaultWidthAssets, items, { grass: 1 }, chars);
      }).not.toThrow();
      expect(() => {
        validateConfigFrames(defaultWidthAssets, items, { grass: 2 }, chars);
      }).toThrow('Tile "grass": frame 2 is out of bounds');
    });

    it('rejects non-positive asset frame counts while accepting omitted counts', () => {
      const validAssets = Object.fromEntries(BASE_RESOURCE_KEYS.map((key) => [key, { src: `${key}.png` }]));
      expect(() => createAssetsSchema(validAssets)).not.toThrow();
      expect(() => createAssetsSchema({ ...validAssets, items: { src: 'items.png', hFrames: 0 } })).toThrow();
      expect(() => createAssetsSchema({ ...validAssets, font: { src: 'font.png', vFrames: -1 } })).toThrow();
    });
  });

  it('rejects invalid values and empty registries', () => {
    expect(() => createTilesFrameMapSchema({ grass: 'invalid' })).toThrow();
    expect(() => createTilesFrameMapSchema({})).toThrow();
  });
});
