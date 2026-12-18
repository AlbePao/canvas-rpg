import { beforeAll, describe, expect, it, vi } from 'vitest';
import { loadTestImage } from '../../test/assetFixtures';
import { GameRegistry } from '../GameRegistry';
import { Vector2 } from '../Vector2';
import { createSpriteTextLine, createSpriteTextLines, drawTextLine } from './text.utils';

describe('sprite text utilities', () => {
  beforeAll(async () => {
    GameRegistry.chars.load({
      A: { frame: 0, width: 2 },
      B: { frame: 1, width: 4 },
    });
    GameRegistry.assets.load({
      font: {
        resource: await loadTestImage(),
        hFrames: 2,
        vFrames: 1,
        frameSize: new Vector2(8, 8),
        position: new Vector2(0, 0),
      },
    });
  });

  it('calculates text width including character and word spacing', () => {
    expect(createSpriteTextLine('AB A', 'test').width).toBe(17);
  });

  it('creates per-word sprites and counts characters per line', () => {
    const [line] = createSpriteTextLines(['AB A'], 'dialogue');

    expect(line?.finalCharIndex).toBe(3);
    expect(line?.words.map(({ wordWidth, chars }) => [wordWidth, chars.length])).toEqual([
      [6, 2],
      [2, 1],
    ]);
    expect(line?.words[0]?.chars[0]?.sprite.id).toBe('dialogue-char-A');
  });

  it('draws characters with character and word spacing', () => {
    const { words } = createSpriteTextLine('AB A', 'draw-test');
    const drawImage = vi.fn<(...args: unknown[]) => void>();
    const context: Pick<CanvasRenderingContext2D, 'drawImage'> = { drawImage };

    drawTextLine(context as CanvasRenderingContext2D, words, 10, 20);

    expect(drawImage.mock.calls.map(([, , , , , x, y]) => [x, y])).toEqual([
      [5, 20],
      [8, 20],
      [16, 20],
    ]);
  });
});
