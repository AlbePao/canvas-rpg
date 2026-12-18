import { describe, expect, it, vi } from 'vitest';
import { Animations } from '../../lib/Animations';
import { FrameIndexPattern } from '../../lib/FrameIndexPattern';
import { Vector2 } from '../../lib/Vector2';
import { loadTestImage } from '../../test/assetFixtures';
import { Sprite } from './Sprite';

describe('Sprite', () => {
  it('uses the asset sheet geometry but applies explicit crop and offset overrides', async () => {
    const resource = await loadTestImage();
    const sprite = Sprite.fromAsset(
      { resource, hFrames: 2, frameSize: new Vector2(16, 16), position: new Vector2(7, 9) },
      {
        id: 'large-sprite',
        frame: 3,
        frameSize: new Vector2(8, 8),
        frameOriginSize: new Vector2(16, 16),
        position: undefined,
      },
    );
    const drawImage = vi.fn();
    const context = { drawImage } as unknown as CanvasRenderingContext2D;

    sprite.draw(context, 10, 20);

    expect(drawImage).toHaveBeenCalledWith(resource.image, 16, 16, 8, 8, 10, 20, 8, 8);
  });

  it('keeps inherited sprite offsets and frame sizes in pixels', async () => {
    const resource = await loadTestImage();
    const sprite = Sprite.fromAsset(
      { resource, frameSize: new Vector2(32, 32), position: new Vector2(-8, -20) },
      { id: 'offset-sprite' },
    );
    const drawImage = vi.fn();
    const context = { drawImage } as unknown as CanvasRenderingContext2D;

    sprite.draw(context, 16, 32);

    expect(drawImage).toHaveBeenCalledWith(resource.image, 0, 0, 32, 32, 8, 12, 32, 32);
  });

  it('rejects an initial frame outside its sprite sheet', async () => {
    const resource = await loadTestImage();

    expect(() => new Sprite({ id: 'invalid-frame', resource, hFrames: 2, vFrames: 2, frame: 4 })).toThrow(RangeError);
  });

  it('updates the displayed frame from its animation pattern', async () => {
    const animations = new Animations(
      new Map([
        [
          'walk',
          new FrameIndexPattern({
            duration: 10,
            frames: [
              { time: 0, frame: 0 },
              { time: 5, frame: 1 },
            ],
          }),
        ],
      ]),
    );
    const sprite = new Sprite({ id: 'animated-sprite', resource: await loadTestImage(), animations });

    sprite.step(5);

    expect(sprite.frame).toBe(1);
  });
});
