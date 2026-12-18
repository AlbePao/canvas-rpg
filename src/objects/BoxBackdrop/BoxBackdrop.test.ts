import { describe, expect, it, vi } from 'vitest';
import { GameRegistry } from '../../lib/GameRegistry';
import { loadTestImage } from '../../test/assetFixtures';
import { BoxBackdrop } from './BoxBackdrop';

describe('BoxBackdrop pixel dimensions', () => {
  it('clips partial tiles to the requested bounds and places the corners once', async () => {
    GameRegistry.assets.load({
      backdrop: { resource: await loadTestImage(), hFrames: 3, vFrames: 3 },
    });
    const rect = vi.fn();
    const drawImage = vi.fn();
    const restore = vi.fn();
    const context = {
      save: vi.fn(),
      restore,
      beginPath: vi.fn(),
      rect,
      clip: vi.fn(),
      drawImage,
    } as unknown as CanvasRenderingContext2D;
    const box = new BoxBackdrop({ id: 'box', x: 0.6875, y: 0.1875, width: 50, height: 35 });

    box.draw(context, 5, 7);

    expect(rect).toHaveBeenCalledWith(16, 10, 50, 35);
    expect(drawImage.mock.lastCall?.slice(1)).toEqual([32, 32, 16, 16, 50, 29, 16, 16]);
    expect(restore).toHaveBeenCalledOnce();
    box.destroy();
  });
});
