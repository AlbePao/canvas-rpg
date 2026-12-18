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

  it('draws each character with spacing and returns the total line width', () => {
    const [line] = createSpriteTextLines(['AB'], 'draw-test');
    const drawImage = vi.fn();
    const context = { drawImage } as unknown as CanvasRenderingContext2D;

    const width = drawTextLine(context, line?.words ?? [], 10, 20);

    expect(width).toBe(11);
    expect(drawImage).toHaveBeenCalledTimes(2);
    expect(drawImage.mock.calls[0]?.[5]).toBe(5);
    expect(drawImage.mock.calls[1]?.[5]).toBe(8);
  });
});
