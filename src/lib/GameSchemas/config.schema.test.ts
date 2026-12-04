import { describe, expect, it } from 'vitest';
import { createDecorationsFrameMapSchema, createTilesFrameMapSchema } from './config.schema';

describe('config schema key extraction', () => {
  it('returns the validated schema and its keys', () => {
    const data = { tree: { baseFrame: 1 }, rock: { baseFrame: 2 } };
    const { schema, keys } = createDecorationsFrameMapSchema(data);

    expect(keys).toEqual(['tree', 'rock']);
    expect(schema.parse(data)).toEqual(data);
  });

  it('rejects invalid values and empty registries', () => {
    expect(() => createTilesFrameMapSchema({ grass: 'invalid' })).toThrow();
    expect(() => createTilesFrameMapSchema({})).toThrow();
  });
});
