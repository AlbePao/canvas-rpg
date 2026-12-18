import type { z } from 'zod';
import { safeJsonParse } from '../Game/game.utils';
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

export function decodeStoredJson<T>(
  value: string,
  schema: z.ZodType<T>,
):
  | { success: true; data: T }
  | { success: false; kind: 'json'; error: SyntaxError }
  | { success: false; kind: 'schema'; error: z.ZodError<T> } {
  let parsed: unknown;
  try {
    parsed = safeJsonParse<unknown>(value);
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
    return { success: false, kind: 'json', error };
  }

  const result = schema.safeParse(parsed);
  return result.success ? result : { success: false, kind: 'schema', error: result.error };
}
