import { z } from 'zod';
import type { GridCoords } from '../../objects/Level/level.types';
import type { MovableObjectBehavior } from '../../objects/MovableObject/movableObject.types';
import { DIRECTIONS } from '../../types/directions';
import type { GridUnits2D, PixelUnits2D, Units2D } from '../Vector2/vector2.types';

export const LevelsIdsSchema = z.array(z.string()) satisfies z.ZodType<string[]>;

const CoordinateSchema = z
  .object({
    x: z.number().int(),
    y: z.number().int(),
  })
  .strict() satisfies z.ZodType<Units2D>;

export const GridCellSchema: z.ZodType<GridUnits2D> = CoordinateSchema;
export const PixelPositionSchema: z.ZodType<PixelUnits2D> = CoordinateSchema;
export const SizeSchema = z.strictObject({
  x: z.number().positive(),
  y: z.number().positive(),
}) satisfies z.ZodType<PixelUnits2D>;

export const GridSizeSchema = z.strictObject({
  x: z.int().positive(),
  y: z.int().positive(),
}) satisfies z.ZodType<GridUnits2D>;

export const WallCoordSchema = z.templateLiteral([z.number().int(), z.literal(','), z.number().int()]).refine(
  (coordinates) =>
    coordinates.split(',').every((component) => {
      const value = Number(component);
      return Number.isSafeInteger(value) && String(value) === component;
    }),
  'Grid coordinates must use canonical safe integers (x,y)',
) satisfies z.ZodType<GridCoords>;

export const MovableObjectBehaviorSchema = z
  .object({
    type: z.unknown(),
    direction: z.enum(DIRECTIONS),
  })
  .strict() satisfies z.ZodType<MovableObjectBehavior>;
