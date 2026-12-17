import { describe, expect, it } from 'vitest';
import { GameObject } from './GameObject';
import type { GameObjectConfig, GameObjectDrawLayer } from './gameObject.types';

const ctx = {} as CanvasRenderingContext2D;

class Probe extends GameObject {
  constructor(
    config: GameObjectConfig,
    private readonly _drawn: string[],
  ) {
    super(config);
  }

  override drawImage(): void {
    this._drawn.push(this.id);
  }
}

function drawChildren(children: { id: string; y: number; drawLayer?: GameObjectDrawLayer }[]): string[] {
  const drawn: string[] = [];
  const parent = new GameObject({ id: 'parent' });

  for (const { id, y, drawLayer } of children) {
    const child = new Probe({ id, y }, drawn);

    if (drawLayer) {
      child.drawLayer = drawLayer;
    }

    parent.addChild(child);
  }

  parent.draw(ctx, 0, 0);
  return drawn;
}

describe('GameObject draw order', () => {
  it('draws children from top to bottom', () => {
    expect(
      drawChildren([
        { id: 'low', y: 5 },
        { id: 'high', y: 1 },
        { id: 'middle', y: 3 },
      ]),
    ).toEqual(['high', 'middle', 'low']);
  });

  it('draws children at the same Y in reverse insertion order', () => {
    const children = Array.from({ length: 20 }, (_, index) => ({ id: `child-${index}`, y: 2 }));

    expect(drawChildren(children)).toEqual(children.map(({ id }) => id).reverse());
  });

  it('draws floor children first and worldTop children last', () => {
    expect(
      drawChildren([
        { id: 'top', y: 0, drawLayer: 'worldTop' },
        { id: 'body', y: 9 },
        { id: 'floor', y: 9, drawLayer: 'floor' },
      ]),
    ).toEqual(['floor', 'body', 'top']);
  });
});

describe('GameObject position', () => {
  it('converts grid coordinates to pixels, including negative and fractional values', () => {
    const object = new GameObject({ id: 'position', x: -2, y: 0.5 });

    expect(object.position).toMatchObject({ x: -32, y: 8 });
  });
});

describe('GameObject.destroy', () => {
  it('destroys every child and detaches itself from its parent', () => {
    const drawn: string[] = [];
    const parent = new GameObject({ id: 'parent' });
    const child = new GameObject({ id: 'child' });
    const grandchildren = ['a', 'b', 'c'].map((id) => new Probe({ id }, drawn));
    grandchildren.forEach((grandchild) => {
      child.addChild(grandchild);
    });
    parent.addChild(child);

    child.destroy();
    parent.draw(ctx, 0, 0);
    child.draw(ctx, 0, 0);

    expect(drawn).toEqual([]);
  });
});
