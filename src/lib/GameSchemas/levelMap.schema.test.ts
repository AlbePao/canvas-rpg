import { describe, expect, it } from 'vitest';
import type { LevelSchemas } from './gameSchemas.types';
import { createLevelMapSchema } from './levelMap.schema';

describe('levelMap.schema - Business Logic Validation', () => {
  const levelSchemas: LevelSchemas = {
    assetKeys: ['background', 'npc'],
    decorationKeys: ['tree', 'rock'],
    itemKeys: ['potion', 'sword'],
    levelsIds: ['level1', 'level2', 'level3'],
    tileKeys: ['grass', 'water'],
  };

  const schema = createLevelMapSchema(levelSchemas);
  const battle = {
    background: 'background',
    addsFlag: 'WON',
    team: [],
    rewardsData: { text: [], money: 0, itemKeys: [], experience: 0 },
  };
  const npc = {
    type: 'Npc',
    id: 'npc1',
    x: 1,
    y: 1,
    npc: 'npc',
    interactionConfig: { content: [{ text: ['Fight'], battle }] },
  };
  const levelWithAssets = {
    id: 'level1',
    heroDefaultPosition: { x: 0, y: 0 },
    background: { resource: 'background' },
    gameObjects: [npc],
    walls: [],
    tiles: {},
  };

  it('accepts registered level, NPC and battle assets', () => {
    expect(schema.safeParse(levelWithAssets).success).toBe(true);
  });

  it('rejects behavior that an Exit would ignore', () => {
    const exit = {
      type: 'Exit',
      id: 'exit1',
      x: 1,
      y: 1,
      newLevelId: 'level2',
      newHeroPosition: { x: 0, y: 0 },
      behaviorConfig: [{ type: 'walk', direction: 'left' }],
    };
    expect(schema.safeParse({ ...levelWithAssets, gameObjects: [exit] }).success).toBe(false);
  });

  it.each([{ battle }, { options: [{ key: 'take', text: 'Take' }] }])(
    'rejects unsupported chest dialogue: %j',
    (scenario) => {
      const chest = {
        type: 'Chest',
        id: 'chest1',
        x: 1,
        y: 1,
        interactionConfig: { content: [{ text: ['Open'], ...scenario }] },
      };
      expect(schema.safeParse({ ...levelWithAssets, gameObjects: [chest] }).success).toBe(false);
    },
  );

  it('rejects noncanonical coordinate keys in tiles and walls', () => {
    expect(schema.safeParse({ ...levelWithAssets, tiles: { '1,2': 'grass', '01,2': 'water' } }).success).toBe(false);
    expect(schema.safeParse({ ...levelWithAssets, walls: ['1,2', '01,2'] }).success).toBe(false);
  });

  it('rejects pixel frame sizes in a level background', () => {
    expect(
      schema.safeParse({ ...levelWithAssets, background: { resource: 'background', frameSize: { x: 320, y: 180 } } })
        .success,
    ).toBe(false);
  });

  it.each([
    ['level background', { ...levelWithAssets, background: { ...levelWithAssets.background, resource: 'missing' } }],
    ['NPC', { ...levelWithAssets, gameObjects: [{ ...npc, npc: 'missing' }] }],
    [
      'battle background',
      {
        ...levelWithAssets,
        gameObjects: [
          {
            ...npc,
            interactionConfig: { content: [{ text: ['Fight'], battle: { ...battle, background: 'missing' } }] },
          },
        ],
      },
    ],
  ])('rejects an unknown %s asset', (_name, level) => {
    expect(schema.safeParse(level).success).toBe(false);
  });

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
