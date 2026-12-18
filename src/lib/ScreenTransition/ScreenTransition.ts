import { Events } from '../Events';
import { Game } from '../Game';
import { SCREEN_TRANSITION_END, SCREEN_TRANSITION_START } from './screenTransition.constants';
import type { ScreenTransitionCallback, ScreenTransitionConfig } from './screenTransition.types';

export class ScreenTransition {
  private readonly _element: HTMLDivElement;

  constructor(callback: ScreenTransitionCallback, config: ScreenTransitionConfig = { transition: 'fadeWhite' }) {
    const gameContainer = document.getElementById(Game.containerId);

    if (!gameContainer) {
      throw new DOMException('ScreenTransition: game container not found.', 'NotFoundError');
    }

    this._element = document.createElement('div');
    this._element.classList.add('ScreenTransition', 'fade-in');
    this._element.dataset['transition'] = config.transition;
    this._element.addEventListener(
      'animationend',
      () => {
        void this._runCallback(callback);
      },
      { once: true },
    );
    gameContainer.appendChild(this._element);
    Events.emit(SCREEN_TRANSITION_START, this);
  }

  private async _runCallback(callback: ScreenTransitionCallback): Promise<void> {
    try {
      await callback();
    } catch (error) {
      console.error('ScreenTransition callback failed:', error);
    } finally {
      this._stop();
    }
  }

  private _stop(): void {
    this._element.addEventListener(
      'animationend',
      () => {
        this._element.remove();
        Events.emit(SCREEN_TRANSITION_END, this);
      },
      { once: true },
    );
    this._element.classList.replace('fade-in', 'fade-out');
  }
}
