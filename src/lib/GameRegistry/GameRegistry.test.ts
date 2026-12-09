import { describe, expect, it } from 'vitest';
import { GameRegistry } from './GameRegistry';

describe('GameRegistry', () => {
  it('returns no animation config before animation data is loaded', () => {
    expect(GameRegistry.getAnimationConfig('hero')).toBeNull();
  });

  it('loads level ids and exposes the first id and an independent id list', () => {
    GameRegistry.loadLevelsIdsRegistry(['village', 'forest']);

    expect(GameRegistry.getFirstLevelId()).toBe('village');
    const levelIds = GameRegistry.getLevelIds();
    expect(levelIds).toEqual(['village', 'forest']);
    levelIds.pop();
    expect(GameRegistry.getLevelIds()).toEqual(['village', 'forest']);
  });

  it('returns all or a selected tile animation config', () => {
    const water = { duration: 10, frames: [{ time: 0, frame: 0 }] };
    GameRegistry.loadAnimationsRegistry({
      hero: {},
      npc: {},
      tiles: { water },
    });

    expect(GameRegistry.getAnimationConfig('tiles')).toEqual({ water });
    expect(GameRegistry.getAnimationConfig('tiles', 'water')).toEqual({ water });
    expect(GameRegistry.getAnimationConfig('tiles', 'missing')).toBeNull();
    expect(GameRegistry.getAnimationConfig('npc')).toEqual({});
  });
});
