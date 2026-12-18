import type { FrameIndexPattern } from '../FrameIndexPattern';
import type { AnimationsPatterns } from './animations.types';

export class Animations {
  private _activeKey: string;
  private _activePattern: FrameIndexPattern;
  private _isPaused = false;

  constructor(private readonly _patterns: AnimationsPatterns) {
    const first = this._patterns.entries().next().value;

    if (!first) {
      throw new DOMException('Animations: no frame patterns are available', 'NotFoundError');
    }

    [this._activeKey, this._activePattern] = first;
  }

  get frame(): number {
    return this._activePattern.frame;
  }

  play(key: string, startAtTime = 0): void {
    // Already playing this one
    if (this._activeKey === key) {
      return;
    }

    const pattern = this._patterns.get(key);
    if (!pattern) {
      throw new DOMException(`Animations: frame pattern "${key}" does not exist`, 'NotFoundError');
    }

    pattern.currentTime = startAtTime;
    this._activeKey = key;
    this._activePattern = pattern;
  }

  step(delta: number): void {
    if (this._isPaused) {
      return;
    }

    this._activePattern.step(delta);
  }

  pause(): void {
    this._isPaused = true;
  }

  resume(): void {
    this._isPaused = false;
  }
}
