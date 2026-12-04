import type { z } from 'zod';

export interface LevelSchemas {
  assetKeys: string[];
  decorationKeys: string[];
  itemKeys: string[];
  levelsIds: string[];
  tileKeys: string[];
}

export interface SchemaWithKeys<T> {
  schema: z.ZodType<T>;
  keys: string[];
}
