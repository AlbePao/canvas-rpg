import { describe, expect, it } from 'vitest';
import { GameObject } from '../../lib/GameObject';
import { Vector2 } from '../../lib/Vector2';
import { getStandingFrame, moveTowards } from './movableObject.utils';

describe('movable object utilities', () => {
  it.each([
    ['up', 'standUp'],
    ['down', 'standDown'],
    ['left', 'standLeft'],
    ['right', 'standRight'],
  ] as const)('maps %s to its standing animation', (direction, frame) => {
    expect(getStandingFrame(direction)).toBe(frame);
  });

  it('moves directly to the destination when it is within one step', () => {
    const object = new GameObject({ id: 'mover', x: 0, y: 0 });

    const remaining = moveTowards(object, new Vector2(3, 4), 5);

    expect(object.position).toMatchObject({ x: 3, y: 4 });
    expect(remaining).toBe(0);
  });

  it('moves along the normalized direction and returns the remaining distance', () => {
    const object = new GameObject({ id: 'mover', x: 0, y: 0 });

    const remaining = moveTowards(object, new Vector2(3, 4), 2);

    expect(object.position.x).toBeCloseTo(1.2);
    expect(object.position.y).toBeCloseTo(1.6);
    expect(remaining).toBeCloseTo(3);
  });

  it('does not move when already at the destination', () => {
    const object = new GameObject({ id: 'mover', x: 0.125, y: 0.1875 });

    expect(moveTowards(object, object.position.duplicate(), 1)).toBe(0);
    expect(object.position).toMatchObject({ x: 2, y: 3 });
  });
});
