import { z } from 'zod';
import type { SchemaWithKeys } from './gameSchemas.types';

export function createSchemaWithKeys<T extends Record<string, unknown>>(
  schema: z.ZodType<T>,
  data: unknown,
): SchemaWithKeys<T> {
  const parsedData = schema.parse(data);
  const keys = z.array(z.string()).nonempty().parse(Object.keys(parsedData));
  return { schema, keys };
}
