import { GameObject } from '../../lib/GameObject';
import type { BoxBackdropConfig } from './boxBackdrop.types';
import { createBackdropFrames } from './boxBackdrop.utils';

const BACKDROP_TILE_SIZE = 16;

/**
 * BoxBackdrop generates a composited textured box using a 3x3 grid sprite.
 * The sprite layout is:
 * 0=top-left, 1=top-center, 2=top-right,
 * 3=left, 4=center, 5=right,
 * 6=bottom-left, 7=bottom-center, 8=bottom-right
 *
 * Each frame is 16x16 pixels.
 * Borders are 1 cell thick; interior is tiled with center sprite.
 */
export class BoxBackdrop extends GameObject {
  private _width: number;
  private _height: number;
  private readonly _frames = createBackdropFrames();

  constructor(config: BoxBackdropConfig) {
    const { id, x = 0, y = 0, width, height } = config;

    super({
      id,
      x,
      y,
    });

    this._width = width;
    this._height = height;
  }

  updateSize(width: number, height: number): void {
    this._width = width;
    this._height = height;
  }

  override drawImage(ctx: CanvasRenderingContext2D, drawPosX: number, drawPosY: number): void {
    const baseX = drawPosX;
    const baseY = drawPosY;
    const right = this._width - BACKDROP_TILE_SIZE;
    const bottom = this._height - BACKDROP_TILE_SIZE;

    ctx.save();
    try {
      ctx.beginPath();
      ctx.rect(baseX, baseY, this._width, this._height);
      ctx.clip();

      // Draw top row
      this._frames[0].drawImage(ctx, baseX, baseY); // Top-left
      for (let x = BACKDROP_TILE_SIZE; x < right; x += BACKDROP_TILE_SIZE) {
        this._frames[1].drawImage(ctx, baseX + x, baseY); // Top-center
      }
      this._frames[2].drawImage(ctx, baseX + right, baseY); // Top-right

      // Draw middle rows
      for (let y = BACKDROP_TILE_SIZE; y < bottom; y += BACKDROP_TILE_SIZE) {
        this._frames[3].drawImage(ctx, baseX, baseY + y); // Left
        for (let x = BACKDROP_TILE_SIZE; x < right; x += BACKDROP_TILE_SIZE) {
          this._frames[4].drawImage(ctx, baseX + x, baseY + y); // Center
        }
        this._frames[5].drawImage(ctx, baseX + right, baseY + y); // Right
      }

      // Draw bottom row
      this._frames[6].drawImage(ctx, baseX, baseY + bottom); // Bottom-left
      for (let x = BACKDROP_TILE_SIZE; x < right; x += BACKDROP_TILE_SIZE) {
        this._frames[7].drawImage(ctx, baseX + x, baseY + bottom); // Bottom-center
      }
      this._frames[8].drawImage(ctx, baseX + right, baseY + bottom); // Bottom-right
    } finally {
      ctx.restore();
    }
  }
}
