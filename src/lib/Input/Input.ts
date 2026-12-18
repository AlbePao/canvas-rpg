import type { Directions } from '../../types/directions';
import { Events } from '../Events';
import { DIRECTION_TAP, HOLD_THRESHOLD, KEY_CODES_BY_DIRECTION } from './input.constants';
import { getDirectionFromCode } from './input.utils';

export class Input {
  private readonly _pressedKeys = new Set<string>();
  private readonly _justPressedKeys = new Set<string>();

  private readonly _directionPressTime: Record<Directions, number> = {
    up: 0,
    down: 0,
    left: 0,
    right: 0,
  };

  private readonly _heldDirections: Directions[] = [];
  private readonly _heldDirectionSet = new Set<Directions>();
  private readonly _pressedDirections = new Set<Directions>();

  constructor() {
    document.addEventListener('keydown', this._handleKeyDown);
    document.addEventListener('keyup', this._handleKeyUp);
    window.addEventListener('blur', this._reset);
  }

  get direction(): Directions | null {
    return this._heldDirections[0] ?? null;
  }

  update(): void {
    const now = performance.now();

    for (const direction of this._pressedDirections) {
      if (this._heldDirectionSet.has(direction)) {
        continue;
      }

      const pressedAt = this._directionPressTime[direction];
      if (pressedAt > 0 && now - pressedAt >= HOLD_THRESHOLD) {
        this._pushDirectionFront(direction);
      }
    }

    this._justPressedKeys.clear();
  }

  isPressed(keyCode: string): boolean {
    return this._pressedKeys.has(keyCode);
  }

  getActionJustPressed = (keyCode: string): boolean => this._justPressedKeys.has(keyCode);

  destroy(): void {
    document.removeEventListener('keydown', this._handleKeyDown);
    document.removeEventListener('keyup', this._handleKeyUp);
    window.removeEventListener('blur', this._reset);
    this._reset();
  }

  private readonly _handleKeyDown = (event: KeyboardEvent): void => {
    const { code, repeat } = event;
    const direction = getDirectionFromCode(code);

    if (direction) {
      event.preventDefault();
    }

    if (repeat || this._pressedKeys.has(code)) {
      return;
    }

    this._pressedKeys.add(code);
    this._justPressedKeys.add(code);

    if (!direction) {
      return;
    }

    if (!this._pressedDirections.has(direction)) {
      this._pressedDirections.add(direction);
      this._directionPressTime[direction] = performance.now();
    }

    if (this._heldDirections.length > 0) {
      this._pushDirectionFront(direction);
    }
  };

  private readonly _handleKeyUp = (event: KeyboardEvent): void => {
    const { code } = event;
    if (!this._pressedKeys.delete(code)) {
      return;
    }

    const direction = getDirectionFromCode(code);
    if (!direction || KEY_CODES_BY_DIRECTION[direction].some((alias) => this._pressedKeys.has(alias))) {
      return;
    }

    const pressedAt = this._directionPressTime[direction];
    const heldDuration = pressedAt > 0 ? performance.now() - pressedAt : 0;
    const wasAlreadyMoving = this._heldDirectionSet.has(direction);

    if (heldDuration < HOLD_THRESHOLD && !wasAlreadyMoving) {
      Events.emit<Directions>(DIRECTION_TAP, direction);
    }

    this._pressedDirections.delete(direction);
    this._directionPressTime[direction] = 0;
    this._removeDirection(direction);
  };

  private _pushDirectionFront(direction: Directions): void {
    if (this._heldDirectionSet.has(direction)) {
      this._removeDirection(direction);
    }

    this._heldDirections.unshift(direction);
    this._heldDirectionSet.add(direction);
  }

  private _removeDirection(direction: Directions): void {
    if (!this._heldDirectionSet.has(direction)) {
      return;
    }

    const index = this._heldDirections.indexOf(direction);
    if (index !== -1) {
      this._heldDirections.splice(index, 1);
    }

    this._heldDirectionSet.delete(direction);
  }

  private readonly _reset = (): void => {
    this._pressedKeys.clear();
    this._justPressedKeys.clear();
    this._pressedDirections.clear();
    this._heldDirections.length = 0;
    this._heldDirectionSet.clear();

    this._directionPressTime.up = 0;
    this._directionPressTime.down = 0;
    this._directionPressTime.left = 0;
    this._directionPressTime.right = 0;
  };
}
