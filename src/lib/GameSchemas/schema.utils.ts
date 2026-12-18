import type { z } from 'zod';
import type { ParsedConfigWithKeys } from './gameSchemas.types';

export function parseConfigWithKeys<T extends Record<string, unknown>>(
  schema: z.ZodType<T>,
  data: unknown,
  registryName: string,
): ParsedConfigWithKeys<T> {
  const parsedData = schema.parse(data);
  const keys = Object.keys(parsedData);
  if (keys.length === 0) {
    throw new RangeError(`${registryName} must contain at least one entry`);
  }
  return { data: parsedData, keys };
}
