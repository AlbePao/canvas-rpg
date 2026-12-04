import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameLoop } from './GameLoop';

const STEP = 1000 / 60;

describe('GameLoop', () => {
  let frames: FrameRequestCallback[];

  const runNextFrame = (timestamp: number): void => {
    const frame = frames.shift();

    if (!frame) {
      throw new Error('No frame has been scheduled');
    }

    frame(timestamp);
  };

  beforeEach(() => {
    frames = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length - 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(performance, 'now').mockReturnValue(0);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('runs one fixed update per accumulated time step, then renders once', () => {
    const update = vi.fn();
    const render = vi.fn();
    new GameLoop(update, render).start();

    runNextFrame(STEP * 2 + 1);

    expect(update).toHaveBeenCalledTimes(2);
    expect(update).toHaveBeenCalledWith(STEP);
    expect(render).toHaveBeenCalledTimes(1);
  });

  it('keeps running after an update throws', () => {
    const update = vi
      .fn()
      .mockImplementationOnce(() => {
        throw new Error('boom');
      })
      .mockImplementation(() => undefined);
    const render = vi.fn();
    new GameLoop(update, render).start();

    runNextFrame(STEP + 1);

    expect(frames).toHaveLength(1);
    expect(console.error).toHaveBeenCalledOnce();

    runNextFrame(STEP * 2 + 2);

    expect(update).toHaveBeenCalledTimes(2);
    expect(render).toHaveBeenCalledTimes(1);
  });

  it('keeps running after a render throws', () => {
    const render = vi.fn().mockImplementationOnce(() => {
      throw new Error('boom');
    });
    new GameLoop(vi.fn(), render).start();

    runNextFrame(STEP + 1);
    runNextFrame(STEP * 2 + 2);

    expect(render).toHaveBeenCalledTimes(2);
  });

  it('stops scheduling frames after stop()', () => {
    const update = vi.fn();
    const loop = new GameLoop(update, vi.fn());
    loop.start();
    loop.stop();

    expect(cancelAnimationFrame).toHaveBeenCalledWith(0);
    runNextFrame(STEP + 1);

    expect(update).not.toHaveBeenCalled();
    expect(frames).toHaveLength(0);
  });
});
