import { describe, expect, it } from 'vitest';
import { FrameIndexPattern } from '../FrameIndexPattern';
import { Animations } from './Animations';
import type { AnimationsPatterns } from './animations.types';
import { validateAnimationFrames } from './animations.utils';

function createPatterns(): AnimationsPatterns {
  return new Map([
    ['idle', new FrameIndexPattern({ duration: 20, frames: [{ time: 0, frame: 0 }] })],
    [
      'walk',
      new FrameIndexPattern({
        duration: 20,
        frames: [
          { time: 0, frame: 1 },
          { time: 5, frame: 2 },
        ],
      }),
    ],
  ]);
}

describe('Animations', () => {
  it('switches patterns and applies the requested start time', () => {
    const animations = new Animations(createPatterns());

    animations.play('walk', 5);

    expect(animations.frame).toBe(2);
  });

  it('does not restart the currently active pattern', () => {
    const animations = new Animations(createPatterns());
    animations.step(5);

    animations.play('idle', 10);

    expect(animations.frame).toBe(0);
    animations.play('walk', 5);
    animations.play('walk', 10);
    expect(animations.frame).toBe(2);
  });

  it('pauses and resumes frame progression', () => {
    const animations = new Animations(createPatterns());
    animations.play('walk');
    animations.pause();
    animations.step(5);
    expect(animations.frame).toBe(1);

    animations.resume();
    animations.step(5);
    expect(animations.frame).toBe(2);
  });

  it('rejects an unknown pattern without replacing the active animation', () => {
    const animations = new Animations(createPatterns());
    animations.play('walk');

    expect(() => {
      animations.play('missing');
    }).toThrowError(expect.objectContaining({ name: 'NotFoundError' }));
    animations.step(5);
    expect(animations.frame).toBe(2);
  });
});

describe('validateAnimationFrames', () => {
  const asset = { hFrames: 3, vFrames: 2 };

  it('accepts in-range non-negative integer frames', () => {
    expect(() => {
      validateAnimationFrames('hero', asset, {
        walk: {
          duration: 10,
          frames: [
            { time: 0, frame: 0 },
            { time: 5, frame: 5 },
          ],
        },
      });
    }).not.toThrow();
  });

  it.each([-1, 6])('rejects out-of-bounds frame %s', (frame) => {
    expect(() => {
      validateAnimationFrames('hero', asset, {
        walk: { duration: 10, frames: [{ time: 0, frame }] },
      });
    }).toThrow(RangeError);
  });

  it('allows any non-negative safe frame when the asset has no vertical frame count', () => {
    expect(() => {
      validateAnimationFrames('hero', { hFrames: 3 }, { walk: { duration: 10, frames: [{ time: 0, frame: 100 }] } });
    }).not.toThrow();
  });
});
