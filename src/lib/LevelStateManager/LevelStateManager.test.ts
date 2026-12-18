import { afterEach, describe, expect, it } from 'vitest';
import { LevelStateManager } from './LevelStateManager';

describe('LevelStateManager', () => {
  afterEach(() => {
    LevelStateManager.state = {};
  });

  it('merges updates for one object without changing other levels or objects', () => {
    LevelStateManager.setObjectState('forest', 'chest', { type: 'Chest', status: 'open' });
    LevelStateManager.setObjectState('forest', 'chest', { type: 'Chest', removed: true });
    LevelStateManager.setObjectState('cave', 'item', { type: 'CollectibleItem', removed: false });

    expect(LevelStateManager.getObjectState('forest', 'chest')).toEqual({
      type: 'Chest',
      status: 'open',
      removed: true,
    });
    expect(LevelStateManager.getObjectState('cave', 'item')).toEqual({ type: 'CollectibleItem', removed: false });
    expect(LevelStateManager.state).toEqual({
      forest: { chest: { type: 'Chest', status: 'open', removed: true } },
      cave: { item: { type: 'CollectibleItem', removed: false } },
    });
  });

  it('rejects updates with a different object type without changing the state', () => {
    LevelStateManager.setObjectState('forest', 'chest', { type: 'Chest', status: 'open' });

    expect(() => {
      LevelStateManager.setObjectState('forest', 'chest', { type: 'CollectibleItem', removed: true });
    }).toThrow('incompatible state type');
    expect(LevelStateManager.getObjectState('forest', 'chest')).toEqual({ type: 'Chest', status: 'open' });
  });

  it('returns null for objects without creating state for their level', () => {
    expect(LevelStateManager.getObjectState('unvisited-level', 'chest')).toBeNull();
    expect(LevelStateManager.state).toEqual({});
  });

  it('restores serialized state and excludes unsafe level keys', () => {
    LevelStateManager.state = JSON.parse(
      '{"safe-level":{"chest":{"type":"Chest","status":"open"}},"__proto__":{"polluted":true}}',
    ) as typeof LevelStateManager.state;

    expect(LevelStateManager.getObjectState('safe-level', 'chest')).toEqual({ type: 'Chest', status: 'open' });
    expect(LevelStateManager.state).toEqual({ 'safe-level': { chest: { type: 'Chest', status: 'open' } } });
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
  });
});
