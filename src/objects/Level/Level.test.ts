// Loaded first to mirror the app's boot order: `Game` pulls in the whole object graph and resolves its circular imports
import { describe, expect, it } from 'vitest';
import '../../lib/Game';
import { GameObject } from '../../lib/GameObject';
import { Level } from './Level';

function createLevel(): Level {
  const level = new Level({ id: 'test-level' });

  level.walls.add('16,0');

  const rock = new GameObject({ id: 'rock', x: 2, y: 0 });
  rock.isSolid = true;
  level.addChild(rock);

  const flower = new GameObject({ id: 'flower', x: 3, y: 0 });
  level.addChild(flower);

  return level;
}

describe('Level.isWalkable', () => {
  it('allows empty cells', () => {
    expect(createLevel().isWalkable(0, 0)).toBe(true);
  });

  it('blocks walls', () => {
    expect(createLevel().isWalkable(16, 0)).toBe(false);
  });

  it('blocks cells occupied by solid objects', () => {
    expect(createLevel().isWalkable(32, 0)).toBe(false);
  });

  it('allows cells occupied only by non-solid objects', () => {
    expect(createLevel().isWalkable(48, 0)).toBe(true);
  });

  it('allows a cell again once its solid object is removed', () => {
    const level = createLevel();
    const rock = level.getFirstObjectAt(32, 0);

    if (!rock) {
      throw new Error('Expected a rock at 32,0');
    }

    rock.destroy();

    expect(level.isWalkable(32, 0)).toBe(true);
  });
});
