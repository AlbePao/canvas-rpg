import { describe, expect, it, vi } from 'vitest';
import { Animations } from '../../lib/Animations';
import { FrameIndexPattern } from '../../lib/FrameIndexPattern';
import { Vector2 } from '../../lib/Vector2';
import { Sprite } from './Sprite';

function createResource(isLoaded = true): { image: HTMLImageElement; isLoaded: boolean } {
  return { image: new Image(), isLoaded };
}

describe('Sprite', () => {
  it('draws the configured frame crop from a loaded resource', () => {
    const resource = createResource();
    const sprite = new Sprite({
      id: 'large-sprite',
      resource,
      frame: 3,
      hFrames: 2,
      frameSize: new Vector2(8, 8),
      frameOriginSize: new Vector2(16, 16),
    });
    const drawImage = vi.fn();
    const context = { drawImage } as unknown as CanvasRenderingContext2D;

    sprite.drawImage(context, 10, 20);

    expect(drawImage).toHaveBeenCalledWith(resource.image, 16, 16, 8, 8, 10, 20, 8, 8);
  });

  it('skips drawing an unloaded resource', () => {
    const sprite = new Sprite({ id: 'loading-sprite', resource: createResource(false) });
    const drawImage = vi.fn();
    const context = { drawImage } as unknown as CanvasRenderingContext2D;

    sprite.drawImage(context, 0, 0);

    expect(drawImage).not.toHaveBeenCalled();
  });

  it('rejects invalid frame counts and out-of-range frames', () => {
    const resource = createResource();

    expect(() => new Sprite({ id: 'invalid-count', resource, hFrames: 0 })).toThrow(RangeError);
    expect(() => new Sprite({ id: 'invalid-frame', resource, hFrames: 2, vFrames: 2, frame: 4 })).toThrow(RangeError);
  });

  it('updates the displayed frame from its animation pattern', () => {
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
    const sprite = new Sprite({ id: 'animated-sprite', resource: createResource(), animations });

    sprite.step(5);

    expect(sprite.frame).toBe(1);
  });
});
