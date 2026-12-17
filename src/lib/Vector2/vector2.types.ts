export interface Units2D {
  x: number;
  y: number;
}

export interface GridUnits2D extends Units2D {
  readonly __space?: 'grid';
}

export interface PixelUnits2D extends Units2D {
  readonly __space?: 'pixels';
}
