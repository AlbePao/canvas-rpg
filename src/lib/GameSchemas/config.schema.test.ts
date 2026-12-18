import { describe, expect, it } from 'vitest';
import { validateAnimationFrames } from '../Animations/animations.utils';
import {
  BASE_RESOURCE_KEYS,
  parseAnimations,
  parseAssets,
  parseDecorationsFrameMap,
  parseItemsRegistry,
  parseTilesFrameMap,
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

  it('derives runtime item IDs from the JSON registry keys', () => {
    const data = {
      potion: { name: 'Potion', type: 'consumable', frame: 0 },
      sword: { name: 'Sword', type: 'equipable', frame: 1 },
    };
    expect(parseItemsRegistry(data)).toEqual({
      keys: ['potion', 'sword'],
      data: {
        potion: { ...data.potion, itemKey: 'potion' },
        sword: { ...data.sword, itemKey: 'sword' },
      },
    });
  });

  it('returns validated data and its keys', () => {
    const data = { tree: { baseFrame: 1 }, rock: { baseFrame: 2 } };
    const result = parseDecorationsFrameMap(data);

    expect(result.keys).toEqual(['tree', 'rock']);
    expect(result.data).toEqual(data);
  });

  it('validates positive asset dimensions without rejecting negative offsets', () => {
    const assets = Object.fromEntries(BASE_RESOURCE_KEYS.map((key) => [key, { src: `${key}.png` }]));
    const hero = { src: 'hero.png', frameSize: { x: 32, y: 32 }, position: { x: -8, y: -20 } };

    expect(() => parseAssets({ ...assets, hero })).not.toThrow();
    expect(() => parseAssets({ ...assets, hero: { ...hero, frameSize: { x: 1.5, y: 32 } } })).not.toThrow();
    expect(() => parseAssets({ ...assets, hero: { ...hero, frameSize: { x: 0, y: 32 } } })).toThrow();
    expect(() => parseAssets({ ...assets, hero: { ...hero, frameSize: { x: 32, y: -1 } } })).toThrow();
  });

  it('rejects a missing required asset before validating its frame references', () => {
    const assets = Object.fromEntries(
      BASE_RESOURCE_KEYS.filter((key) => key !== 'hero').map((key) => [key, { src: `${key}.png` }]),
    );

    expect(() => parseAssets(assets)).toThrow('hero');
  });

  it('validates additional assets against the same strict asset schema', () => {
    const assets = Object.fromEntries(BASE_RESOURCE_KEYS.map((key) => [key, { src: `${key}.png` }]));

    expect(parseAssets({ ...assets, npcScout: { src: 'npc.png' } }).data['npcScout']).toEqual({ src: 'npc.png' });
    expect(() => parseAssets({ ...assets, npcScout: { src: 'npc.png', unexpected: true } })).toThrow('unexpected');
  });

  it.each([1.5, Number.MAX_SAFE_INTEGER + 1])('rejects frame index %s at the configuration boundary', (frame) => {
    expect(() =>
      parseAnimations({
        npc: {},
        hero: { standDown: { duration: 100, frames: [{ time: 0, frame }] } },
        tiles: {},
      }),
    ).toThrow();
    expect(() => parseTilesFrameMap({ grass: frame })).toThrow();
    expect(() => parseDecorationsFrameMap({ tree: { baseFrame: frame } })).toThrow();
  });

  it('requires decoration dimensions to be positive whole grid units', () => {
    expect(() => parseDecorationsFrameMap({ tree: { baseFrame: 0, size: { x: 2, y: 3 } } })).not.toThrow();
    for (const size of [
      { x: 0, y: 1 },
      { x: 1, y: -1 },
      { x: 1.5, y: 1 },
      { x: 1, y: 1.5 },
    ]) {
      expect(() => parseDecorationsFrameMap({ tree: { baseFrame: 0, size } })).toThrow();
    }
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
      expect(() => parseAssets(validAssets)).not.toThrow();
      expect(() => parseAssets({ ...validAssets, items: { src: 'items.png', hFrames: 0 } })).toThrow();
      expect(() => parseAssets({ ...validAssets, font: { src: 'font.png', vFrames: -1 } })).toThrow();
    });
  });

  it('rejects invalid values and empty registries', () => {
    expect(() => parseTilesFrameMap({ grass: 'invalid' })).toThrow();
    expect(() => parseTilesFrameMap({})).toThrow();
  });
});
