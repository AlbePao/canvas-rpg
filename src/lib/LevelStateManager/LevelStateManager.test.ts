import { afterEach, describe, expect, it } from 'vitest';
import { LevelStateManager } from './LevelStateManager';

describe('LevelStateManager', () => {
  afterEach(() => {
    LevelStateManager.state = {};
  });

  it('merges updates for one object without changing other levels or objects', () => {
    LevelStateManager.setObjectState('forest', 'chest', { status: 'open' });
    LevelStateManager.setObjectState('forest', 'chest', { removed: true });
    LevelStateManager.setObjectState('cave', 'chest', { removed: false });

    expect(LevelStateManager.getObjectState('forest', 'chest')).toEqual({ status: 'open', removed: true });
    expect(LevelStateManager.getObjectState('cave', 'chest')).toEqual({ removed: false });
    expect(LevelStateManager.state).toEqual({
      forest: { chest: { status: 'open', removed: true } },
      cave: { chest: { removed: false } },
    });
  });

  it('returns null for objects without saved state', () => {
    expect(LevelStateManager.getObjectState('unvisited-level', 'chest')).toBeNull();
  });

  it('restores serialized state and excludes unsafe level keys', () => {
    LevelStateManager.state = JSON.parse(
      '{"safe-level":{"chest":{"status":"open"}},"__proto__":{"polluted":true}}',
    ) as typeof LevelStateManager.state;

    expect(LevelStateManager.getObjectState('safe-level', 'chest')).toEqual({ status: 'open' });
    expect(LevelStateManager.state).toEqual({ 'safe-level': { chest: { status: 'open' } } });
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
  });
});
