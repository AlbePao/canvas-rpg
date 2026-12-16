import { FRAME_RATE } from './gameLoop.constants';
import type { RenderCallback, UpdateCallback } from './gameLoop.types';

export class GameLoop {
  private _lastFrameTime = 0;
  private _accumulatedTime = 0;
  private readonly _timeStep = 1000 / FRAME_RATE;
  private _rafId: number | null = null;
  private _isRunning = false;

  constructor(
    private readonly _update: UpdateCallback,
    private readonly _render: RenderCallback,
  ) {}

  private readonly _mainLoop = (timestamp: number): void => {
    if (!this._isRunning) {
      return;
    }

    // Schedule the next frame first, so an exception thrown by an update/render never stops the loop
    this._rafId = requestAnimationFrame(this._mainLoop);

    const deltaTime = timestamp - this._lastFrameTime;
    this._lastFrameTime = timestamp;

    /**
     * Accumulate time since the last frame; capped to prevent a spiral of death
     * when the tab was backgrounded and returns with a large accumulated delta.
     */
    this._accumulatedTime = Math.min(this._accumulatedTime + deltaTime, this._timeStep * 5);

    try {
      // Fixed time step updates if there's enough accumulated time to run one or more fixed updates
      while (this._accumulatedTime >= this._timeStep) {
        this._accumulatedTime -= this._timeStep;
        this._update(this._timeStep); // Here we pass the fixed time step
      }

      // Render
      this._render();
    } catch (error) {
      console.error('GameLoop: frame failed.', error);
    }
  };

  start(): void {
    if (this._isRunning) {
      return;
    }

    this._isRunning = true;
    this._lastFrameTime = performance.now();
    this._rafId = requestAnimationFrame(this._mainLoop);
  }

  stop(): void {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }

    this._isRunning = false;
  }
}
