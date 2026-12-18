import { z } from 'zod';
import type { ParsedConfigWithKeys } from './gameSchemas.types';

export function parseConfigWithKeys<T extends Record<string, unknown>>(
  schema: z.ZodType<T>,
  data: unknown,
): ParsedConfigWithKeys<T> {
  const parsedData = schema.parse(data);
  const keys = Object.keys(parsedData);
  z.array(z.unknown()).min(1).parse(keys);
  return { data: parsedData, keys };
}
