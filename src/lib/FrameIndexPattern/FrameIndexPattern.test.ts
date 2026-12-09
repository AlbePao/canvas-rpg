import { describe, expect, it } from 'vitest';
import { FrameIndexPattern } from './FrameIndexPattern';

describe('FrameIndexPattern', () => {
  it('selects the most recent keyframe at the current time', () => {
    const pattern = new FrameIndexPattern({
      duration: 20,
      frames: [
        { time: 0, frame: 2 },
        { time: 5, frame: 4 },
        { time: 12, frame: 8 },
      ],
    });

    expect(pattern.frame).toBe(2);
    pattern.step(5);
    expect(pattern.frame).toBe(4);
    pattern.step(7);
    expect(pattern.frame).toBe(8);
  });

  it('wraps to the first frame when the animation duration is reached', () => {
    const pattern = new FrameIndexPattern({
      duration: 10,
      frames: [
        { time: 0, frame: 1 },
        { time: 5, frame: 3 },
      ],
    });

    pattern.step(10);

    expect(pattern.currentTime).toBe(0);
    expect(pattern.frame).toBe(1);
  });

  it('throws when no keyframe is active at the current time', () => {
    const pattern = new FrameIndexPattern({
      duration: 10,
      frames: [{ time: 1, frame: 0 }],
    });

    expect(() => pattern.frame).toThrow(RangeError);
  });
});
