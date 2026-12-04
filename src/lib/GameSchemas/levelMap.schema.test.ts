import { describe, expect, it } from 'vitest';
import type { LevelSchemas } from './gameSchemas.types';
import { createLevelMapSchema } from './levelMap.schema';

describe('levelMap.schema - Business Logic Validation', () => {
  const levelSchemas: LevelSchemas = {
    decorationKeys: ['tree', 'rock'],
    itemKeys: ['potion', 'sword'],
    levelsIds: ['level1', 'level2', 'level3'],
    tileKeys: ['grass', 'water'],
  };

  const schema = createLevelMapSchema(levelSchemas);

  it('should accept valid level map', () => {
    const validLevel = {
      id: 'level1',
      heroDefaultPosition: { x: 0, y: 0 },
      gameObjects: [
        {
          type: 'CollectibleItem' as const,
          id: 'item1',
          itemKey: 'potion',
          x: 1,
          y: 1,
        },
        {
          type: 'Exit' as const,
          id: 'exit1',
          newLevelId: 'level2',
          x: 5,
          y: 5,
          newHeroPosition: { x: 0, y: 0 },
        },
      ],
      walls: [],
      tiles: {},
    };

    const result = schema.safeParse(validLevel);
    expect(result.success).toBe(true);
  });

  it('should reject duplicate object IDs in same level', () => {
    const levelWithDuplicateIds = {
      id: 'level1',
      heroDefaultPosition: { x: 0, y: 0 },
      gameObjects: [
        {
          type: 'CollectibleItem' as const,
          id: 'duplicate-id',
          itemKey: 'potion',
          x: 1,
          y: 1,
        },
        {
          type: 'Decoration' as const,
          id: 'duplicate-id',
          key: 'tree',
          x: 2,
          y: 2,
        },
      ],
      walls: [],
      tiles: {},
    };

    const result = schema.safeParse(levelWithDuplicateIds);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ['gameObjects'],
          message: 'Duplicate object id in level "level1": duplicate-id',
        }),
      );
    }
  });

  it('should accept Exit that references valid level', () => {
    const levelWithValidExit = {
      id: 'level1',
      heroDefaultPosition: { x: 0, y: 0 },
      gameObjects: [
        {
          type: 'Exit' as const,
          id: 'exit1',
          newLevelId: 'level2',
          x: 5,
          y: 5,
          newHeroPosition: { x: 0, y: 0 },
        },
      ],
      walls: [],
      tiles: {},
    };

    const result = schema.safeParse(levelWithValidExit);
    expect(result.success).toBe(true);
  });

  it('should reject Exit that references an unknown level', () => {
    const levelWithInvalidExit = {
      id: 'level1',
      heroDefaultPosition: { x: 0, y: 0 },
      gameObjects: [
        {
          type: 'Exit',
          id: 'exit1',
          newLevelId: 'missing',
          x: 5,
          y: 5,
          newHeroPosition: { x: 0, y: 0 },
        },
      ],
      walls: [],
      tiles: {},
    };

    expect(schema.safeParse(levelWithInvalidExit).success).toBe(false);
  });
});
