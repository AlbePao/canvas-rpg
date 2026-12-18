import type { PixelUnits2D } from './vector2.types';

export class Vector2 implements PixelUnits2D {
  declare readonly __space?: 'pixels';
  x: number;
  y: number;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  duplicate(): Vector2 {
    return new Vector2(this.x, this.y);
  }

  matches({ x, y }: PixelUnits2D): boolean {
    return this.x === x && this.y === y;
  }
}
