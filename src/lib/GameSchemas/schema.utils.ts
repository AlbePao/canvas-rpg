import { z } from 'zod';
import type { ParsedConfigWithKeys } from './gameSchemas.types';

export function parseConfigWithKeys<T extends Record<string, unknown>>(
  schema: z.ZodType<T>,
  data: unknown,
): ParsedConfigWithKeys<T> {
  const parsedData = schema.parse(data);
  const keys = z.array(z.string()).min(1).parse(Object.keys(parsedData));
  return { data: parsedData, keys };
}
