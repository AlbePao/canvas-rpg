import { describe, expect, it } from 'vitest';
import { TEST_PIXEL_IMAGE } from '../../test/assetFixtures';
import { loadAssetResources } from './AssetLoader';

describe('AssetLoader', () => {
  it('only publishes loaded images and retains their configured pixel geometry', async () => {
    const assets = await loadAssetResources({
      hero: { src: TEST_PIXEL_IMAGE, frameSize: { x: 16, y: 32 }, position: { x: -8, y: -16 } },
      shadow: { src: TEST_PIXEL_IMAGE },
    });

    expect(assets.get('hero')).toMatchObject({
      frameSize: { x: 16, y: 32 },
      position: { x: -8, y: -16 },
    });
    expect([...assets.values()].map(({ resource }) => resource.image)).toEqual([
      expect.objectContaining({ complete: true, naturalWidth: 1 }),
      expect.objectContaining({ complete: true, naturalWidth: 1 }),
    ]);
  });

  it('rejects the entire load when an image fails', async () => {
    await expect(loadAssetResources({ hero: { src: TEST_PIXEL_IMAGE }, shadow: { src: 'http://[' } })).rejects.toThrow(
      'failed to load asset "shadow"',
    );
  });
});
